const request = require('supertest');
const app = require('../src/app');
const { Product } = require('../../database/models/Product');
const { Order } = require('../../database/models/Order');
const { User } = require('../../database/models/User');
const MarketPrice = require('../../database/models/MarketPrice');
const { runSeed } = require('../../database/seed');

async function registerUser(overrides = {}) {
  const base = {
    name: 'Test Buyer',
    email: `buyer-${Date.now()}-${Math.random().toString(16).slice(2)}@example.com`,
    mobile: '9876543210',
    location: 'Pune, Maharashtra',
    password: 'Password123!',
    role: 'Consumer/Buyer',
  };
  const payload = { ...base, ...overrides };
  return request(app).post('/api/v1/auth/register').send(payload);
}

describe('HarvestHub Backend API Integration Tests', () => {
  test('GET /api/v1/health responds with service and connected dbState', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.service).toBe('HarvestHub API');
    expect(res.body.dbState).toBe('connected');
  });

  test('User registration succeeds, prevents Admin self-registration, and rejects duplicate emails', async () => {
    const email = 'anita.farmer@example.com';

    const first = await registerUser({
      name: 'Anita Sharma',
      email,
      role: 'Farmer',
      farmName: 'Green Valley Orchards',
      farmLocation: 'Nashik, Maharashtra',
      mainCrops: 'Tomatoes, Spinach',
      farmSize: '12 Acres',
    });

    expect(first.status).toBe(201);
    expect(first.body.ok).toBe(true);
    expect(first.body.token).toBeDefined();
    expect(first.body.user.role).toBe('Farmer');
    expect(first.body.user.password).toBeUndefined();

    // Duplicate email rejected with 409
    const duplicate = await registerUser({
      name: 'Anita Duplicate',
      email,
      role: 'Consumer/Buyer',
    });
    expect(duplicate.status).toBe(409);
    expect(duplicate.body.ok).toBe(false);

    // Public Admin self-registration must be rejected
    const adminAttempt = await registerUser({
      name: 'Rogue Admin',
      email: 'rogue@example.com',
      role: 'Admin',
    });
    expect([400, 403]).toContain(adminAttempt.status);
    expect(adminAttempt.body.ok).toBe(false);

    // Verify /auth/me works with JWT
    const meRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${first.body.token}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.user.email).toBe(email);
  });

  test('Returns 403 when a Consumer/Buyer tries to create a product', async () => {
    const buyerReg = await registerUser({
      name: 'Ravi Buyer',
      role: 'Consumer/Buyer',
    });
    const buyerToken = buyerReg.body.token;

    const res = await request(app)
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${buyerToken}`)
      .send({
        name: 'Organic Tomatoes',
        category: 'Vegetables',
        price: 45,
        unit: 'kg',
        availableQty: 100,
        location: 'Pune, Maharashtra',
      });

    expect(res.status).toBe(403);
    expect(res.body.ok).toBe(false);

    // Farmer creating product with UI modal values (Grade A+, tonne) succeeds
    const farmerReg = await registerUser({
      name: 'Modal UI Farmer',
      role: 'Farmer',
      farmName: 'Harvest Valley',
    });
    const modalProd = await request(app)
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${farmerReg.body.token}`)
      .send({
        name: 'Sona Masoori Paddy',
        category: 'Grains',
        price: 42000,
        unit: 'tonne',
        availableQty: 10,
        qualityGrade: 'Grade A+',
        location: 'Mysuru, Karnataka',
      });
    expect(modalProd.status).toBe(201);
    expect(modalProd.body.product.qualityGrade).toBe('Grade A+');
    expect(modalProd.body.product.unit).toBe('tonne');
  });

  test('Rejects an order when requested quantity exceeds available stock and keeps stock intact', async () => {
    const farmerReg = await registerUser({
      name: 'Kiran Patel',
      role: 'Farmer',
      farmName: 'Patel Farms',
    });
    const buyerReg = await registerUser({
      name: 'Meera Nair',
      role: 'Consumer/Buyer',
    });

    const prodRes = await request(app)
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${farmerReg.body.token}`)
      .send({
        name: 'Alphonso Mangoes',
        category: 'Fruits',
        price: 450,
        unit: 'kg',
        availableQty: 20,
        minOrderQty: 1,
        qualityGrade: 'A',
        location: 'Ratnagiri, Maharashtra',
      });

    expect(prodRes.status).toBe(201);
    const productId = prodRes.body.product._id;

    // Order exceeding available stock (25 > 20)
    const badOrderRes = await request(app)
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${buyerReg.body.token}`)
      .send({
        buyerContact: '9876543210',
        deliveryAddress: '42 MG Road, Bengaluru',
        paymentMethod: 'Demo UPI',
        items: [{ productId, qty: 25 }],
      });

    expect(badOrderRes.status).toBe(400);
    expect(badOrderRes.body.ok).toBe(false);

    const productAfter = await Product.findById(productId);
    expect(productAfter.availableQty).toBe(20);
    expect(await Order.countDocuments()).toBe(0);
  });

  test('Simulated payment success deducts stock and marks paid; simulated failure marks failed and restores stock', async () => {
    const farmerReg = await registerUser({
      name: 'Suresh Gowda',
      role: 'Farmer',
      farmName: 'Gowda Spice Estate',
    });
    const buyerReg = await registerUser({
      name: 'Neha Kulkarni',
      role: 'Consumer/Buyer',
    });

    const prodRes = await request(app)
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${farmerReg.body.token}`)
      .send({
        name: 'Erode Turmeric Fingers',
        category: 'Spices',
        price: 180,
        unit: 'kg',
        availableQty: 50,
        location: 'Erode, Tamil Nadu',
      });
    const productId = prodRes.body.product._id;

    // 1. Simulated payment success (Demo UPI)
    const paidOrder = await request(app)
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${buyerReg.body.token}`)
      .send({
        buyerContact: '9811122233',
        deliveryAddress: '15 Indiranagar, Bengaluru',
        paymentMethod: 'Demo UPI',
        deliveryCharge: 40,
        simulateOutcome: 'paid',
        items: [{ productId, qty: 10 }],
      });

    expect(paidOrder.status).toBe(201);
    expect(paidOrder.body.order.paymentStatus).toBe('paid');
    expect(paidOrder.body.order.deliveryStatus).toBe('Payment Confirmed');
    expect(paidOrder.body.order.totalAmount).toBe(1840);

    let updatedProduct = await Product.findById(productId);
    expect(updatedProduct.availableQty).toBe(40);
    const paidOrderDb = await Order.findById(paidOrder.body.order._id);
    expect(paidOrderDb.paymentStatus).toBe('paid');
    expect(paidOrderDb.deliveryStatus).toBe('Payment Confirmed');
    expect(paidOrderDb.stockRestored).toBe(false);

    // Already-paid order rejects simulated failure callback (400) and keeps DB state untouched
    const invalidFailPaid = await request(app)
      .post(`/api/v1/orders/${paidOrder.body.order._id}/payment`)
      .set('Authorization', `Bearer ${buyerReg.body.token}`)
      .send({ outcome: 'failed' });
    expect(invalidFailPaid.status).toBe(400);
    expect((await Product.findById(productId)).availableQty).toBe(40);

    // 2. Simulated payment failure (Demo Card) restores stock
    const failedOrder = await request(app)
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${buyerReg.body.token}`)
      .send({
        buyerContact: '9811122233',
        deliveryAddress: '15 Indiranagar, Bengaluru',
        paymentMethod: 'Demo Card',
        simulateOutcome: 'failed',
        items: [{ productId, qty: 15 }],
      });

    expect(failedOrder.status).toBe(201);
    expect(failedOrder.body.order.paymentStatus).toBe('failed');
    expect(failedOrder.body.order.deliveryStatus).toBe('Cancelled');
    expect(failedOrder.body.order.stockRestored).toBe(true);

    updatedProduct = await Product.findById(productId);
    expect(updatedProduct.availableQty).toBe(40);
    const failedOrderDb = await Order.findById(failedOrder.body.order._id);
    expect(failedOrderDb.paymentStatus).toBe('failed');
    expect(failedOrderDb.deliveryStatus).toBe('Cancelled');
    expect(failedOrderDb.stockRestored).toBe(true);

    // 3. COD starts pending, then simulated payment transition to failed restores remaining stock
    const codOrder = await request(app)
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${buyerReg.body.token}`)
      .send({
        buyerContact: '9811122233',
        deliveryAddress: '15 Indiranagar, Bengaluru',
        paymentMethod: 'Cash on Delivery',
        items: [{ productId, qty: 5 }],
      });
    expect(codOrder.status).toBe(201);
    expect(codOrder.body.order.paymentStatus).toBe('pending');
    expect((await Product.findById(productId)).availableQty).toBe(35);
    expect((await Order.findById(codOrder.body.order._id)).paymentStatus).toBe('pending');

    const failTransition = await request(app)
      .post(`/api/v1/orders/${codOrder.body.order._id}/payment`)
      .set('Authorization', `Bearer ${buyerReg.body.token}`)
      .send({ outcome: 'failed' });
    expect(failTransition.status).toBe(200);
    expect(failTransition.body.order.paymentStatus).toBe('failed');
    expect((await Product.findById(productId)).availableQty).toBe(40);
    const codAfterFailDb = await Order.findById(codOrder.body.order._id);
    expect(codAfterFailDb.paymentStatus).toBe('failed');
    expect(codAfterFailDb.deliveryStatus).toBe('Cancelled');
    expect(codAfterFailDb.stockRestored).toBe(true);

    // Cannot reactivate cancelled order back to Delivered (400)
    const reactivateRes = await request(app)
      .patch(`/api/v1/orders/${codOrder.body.order._id}/status`)
      .set('Authorization', `Bearer ${farmerReg.body.token}`)
      .send({ deliveryStatus: 'Delivered' });
    expect(reactivateRes.status).toBe(400);
    expect((await Order.findById(codOrder.body.order._id)).deliveryStatus).toBe('Cancelled');
  });

  test('Group-buying capacity validation rejects excess joins and marks Funded when filled', async () => {
    const farmerReg = await registerUser({
      name: 'Rajesh Singh',
      role: 'Farmer',
      farmName: 'Singh Grain Co',
    });
    const buyer1 = await registerUser({ name: 'Buyer One', role: 'Consumer/Buyer' });
    const buyer2 = await registerUser({ name: 'Buyer Two', role: 'Consumer/Buyer' });

    const createPoolRes = await request(app)
      .post('/api/v1/group-purchases')
      .set('Authorization', `Bearer ${farmerReg.body.token}`)
      .send({
        title: 'Bulk Basmati 1121 Pool',
        category: 'Grains',
        location: 'Karnal, Haryana',
        requiredQty: 100,
        unit: 'kg',
        groupPrice: 78,
        closingDate: '2026-12-30',
      });

    expect(createPoolRes.status).toBe(201);
    const poolId = createPoolRes.body.groupPurchase._id;

    // Buyer 1 joins with 60 kg
    const join1 = await request(app)
      .post(`/api/v1/group-purchases/${poolId}/join`)
      .set('Authorization', `Bearer ${buyer1.body.token}`)
      .send({
        contact: '9876500001',
        quantity: 60,
        location: 'Delhi',
      });

    expect(join1.status).toBe(200);
    expect(join1.body.groupPurchase.joinedQty).toBe(60);
    expect(join1.body.groupPurchase.status).toBe('Open');

    // Buyer 2 attempts to join with 50 kg (exceeds remaining 40 kg)
    const joinExcess = await request(app)
      .post(`/api/v1/group-purchases/${poolId}/join`)
      .set('Authorization', `Bearer ${buyer2.body.token}`)
      .send({
        contact: '9876500002',
        quantity: 50,
        location: 'Gurugram',
      });

    expect(joinExcess.status).toBe(400);
    expect(joinExcess.body.ok).toBe(false);

    // Buyer 2 joins with exact remaining 40 kg -> pool transitions to Funded
    const joinExact = await request(app)
      .post(`/api/v1/group-purchases/${poolId}/join`)
      .set('Authorization', `Bearer ${buyer2.body.token}`)
      .send({
        contact: '9876500002',
        quantity: 40,
        location: 'Gurugram',
      });

    expect(joinExact.status).toBe(200);
    expect(joinExact.body.groupPurchase.joinedQty).toBe(100);
    expect(joinExact.body.groupPurchase.status).toBe('Funded');
  });

  test('Handles invalid ObjectId, Zod validation errors, pre-harvest reservations, and seed data cleanly', async () => {
    // Seed creates default Admin, 7 categories, and sample market prices
    const seedSummary = await runSeed();
    expect(seedSummary.categoriesCount).toBe(7);
    expect(seedSummary.marketPricesCount).toBe(4);

    const adminUser = await User.findOne({ email: seedSummary.adminEmail });
    expect(adminUser.role).toBe('Admin');

    // Invalid ObjectId returns clean 400
    const badIdRes = await request(app).get('/api/v1/products/not-a-valid-object-id');
    expect(badIdRes.status).toBe(400);
    expect(badIdRes.body.ok).toBe(false);

    // Invalid body returns clean 400 Zod validation response
    const badRegisterRes = await request(app)
      .post('/api/v1/auth/register')
      .send({ email: 'not-an-email', password: '123' });
    expect(badRegisterRes.status).toBe(400);
    expect(badRegisterRes.body.ok).toBe(false);
    expect(Array.isArray(badRegisterRes.body.details)).toBe(true);

    // Harvest & pre-book capacity test
    const farmerReg = await registerUser({
      name: 'PreHarvest Farmer',
      role: 'Farmer',
      farmName: 'Harvest Field',
    });
    const buyerReg = await registerUser({ name: 'PreBook Buyer', role: 'Consumer/Buyer' });

    const harvestRes = await request(app)
      .post('/api/v1/harvests')
      .set('Authorization', `Bearer ${farmerReg.body.token}`)
      .send({
        crop: 'Green Cardamom',
        location: 'Idukki, Kerala',
        expectedDate: '2027-01-20',
        expectedQty: 30,
        unit: 'kg',
        preBookPrice: 1200,
      });
    expect(harvestRes.status).toBe(201);
    const harvestId = harvestRes.body.harvest._id;

    const overReserve = await request(app)
      .post(`/api/v1/harvests/${harvestId}/reserve`)
      .set('Authorization', `Bearer ${buyerReg.body.token}`)
      .send({ contact: '9876543210', quantity: 35, location: 'Kochi' });
    expect(overReserve.status).toBe(400);

    const validReserve = await request(app)
      .post(`/api/v1/harvests/${harvestId}/reserve`)
      .set('Authorization', `Bearer ${buyerReg.body.token}`)
      .send({ contact: '9876543210', quantity: 10, location: 'Kochi' });
    expect(validReserve.status).toBe(201);
    expect(validReserve.body.harvest.availableQty).toBe(20);
  });

  test('Wholesale RFQ negotiation, service booking, and admin verification/analytics workflows function cleanly', async () => {
    const seedSummary = await runSeed();

    const adminLogin = await request(app).post('/api/v1/auth/login').send({
      identifier: seedSummary.adminEmail,
      password: process.env.ADMIN_PASSWORD || 'ChangeMeAdmin123!',
      expectedRole: 'Admin',
    });
    expect(adminLogin.status).toBe(200);
    const adminToken = adminLogin.body.token;

    const farmerReg = await registerUser({
      name: 'Vikram Farmer',
      role: 'Farmer',
      farmName: 'Vikram Produce',
    });
    const wholesalerReg = await registerUser({
      name: 'Metro Traders',
      role: 'Retailer/Wholesaler',
    });
    const providerReg = await registerUser({
      name: 'AgroCare Services',
      role: 'Agricultural Service Provider',
      businessName: 'AgroCare Tractor Co',
      serviceCategories: ['Tractor Rental'],
      serviceLocation: 'Mandya, Karnataka',
      equipmentOffered: '₹950/hour',
    });

    // Role mismatch on login returns 403
    const mismatchLogin = await request(app).post('/api/v1/auth/login').send({
      identifier: farmerReg.body.user.email,
      password: 'Password123!',
      expectedRole: 'Consumer/Buyer',
    });
    expect(mismatchLogin.status).toBe(403);

    // Admin verifies Farmer & Service Provider
    const verifyFarmer = await request(app)
      .patch(`/api/v1/admin/farmers/${farmerReg.body.user._id}/verify`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ verificationStatus: 'Verified' });
    expect(verifyFarmer.status).toBe(200);
    expect(verifyFarmer.body.farmer.farmerVerificationStatus).toBe('Verified');

    const verifyProvider = await request(app)
      .patch(`/api/v1/admin/providers/${providerReg.body.user._id}/verify`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ verificationStatus: 'Verified' });
    expect(verifyProvider.status).toBe(200);
    expect(verifyProvider.body.provider.providerVerificationStatus).toBe('Verified');

    // Wholesale RFQ -> counteroffer -> accept -> bulk order status update
    const rfqRes = await request(app)
      .post('/api/v1/wholesale')
      .set('Authorization', `Bearer ${wholesalerReg.body.token}`)
      .send({
        mode: 'rfq',
        contact: '9880011223',
        productName: 'Sona Masoori Rice',
        quantity: 500,
        unit: 'kg',
        targetPrice: 52,
        deliveryLocation: 'Bengaluru APMC',
      });
    expect(rfqRes.status).toBe(201);
    const rfqId = rfqRes.body.wholesaleRequest._id;

    const quoteRes = await request(app)
      .patch(`/api/v1/wholesale/${rfqId}/negotiate`)
      .set('Authorization', `Bearer ${farmerReg.body.token}`)
      .send({ action: 'quote', farmerQuotation: 56, note: 'Delivered price' });
    expect(quoteRes.status).toBe(200);
    expect(quoteRes.body.wholesaleRequest.farmerQuotation).toBe(56);

    const acceptRes = await request(app)
      .patch(`/api/v1/wholesale/${rfqId}/negotiate`)
      .set('Authorization', `Bearer ${wholesalerReg.body.token}`)
      .send({ action: 'accept', farmerQuotation: 55 });
    expect(acceptRes.status).toBe(200);
    expect(acceptRes.body.wholesaleRequest.status).toBe('Accepted');
    expect(acceptRes.body.wholesaleRequest.bulkOrder.totalAmount).toBe(27500);

    const bulkStatusRes = await request(app)
      .patch(`/api/v1/wholesale/${rfqId}/bulk-status`)
      .set('Authorization', `Bearer ${farmerReg.body.token}`)
      .send({ status: 'Dispatched' });
    expect(bulkStatusRes.status).toBe(200);
    expect(bulkStatusRes.body.wholesaleRequest.bulkOrder.status).toBe('Dispatched');

    // Services listing -> booking -> provider confirmation -> review
    const listServicesRes = await request(app).get('/api/v1/services');
    expect(listServicesRes.status).toBe(200);
    expect(listServicesRes.body.services.length).toBeGreaterThanOrEqual(1);
    const serviceId = listServicesRes.body.services[0]._id;

    const bookingRes = await request(app)
      .post('/api/v1/bookings')
      .set('Authorization', `Bearer ${farmerReg.body.token}`)
      .send({
        serviceId,
        contact: '9988776655',
        location: 'Mandya Farm Plot 4',
        date: '2026-12-28',
        notes: '3 acres rotavator plowing',
      });
    expect(bookingRes.status).toBe(201);
    const bookingId = bookingRes.body.booking._id;

    const confirmBooking = await request(app)
      .patch(`/api/v1/bookings/${bookingId}/status`)
      .set('Authorization', `Bearer ${providerReg.body.token}`)
      .send({ status: 'Confirmed' });
    expect(confirmBooking.status).toBe(200);
    expect(confirmBooking.body.booking.status).toBe('Confirmed');

    const svcReview = await request(app)
      .post(`/api/v1/services/${serviceId}/reviews`)
      .set('Authorization', `Bearer ${farmerReg.body.token}`)
      .send({ rating: 5, comment: 'Punctual service and well-maintained tractor.' });
    expect(svcReview.status).toBe(201);
    expect(svcReview.body.service.ratingAvg).toBe(5);

    // Admin overview, categories, and market prices
    const overviewRes = await request(app)
      .get('/api/v1/admin/overview')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(overviewRes.status).toBe(200);
    expect(overviewRes.body.overview.totalWholesaleRequests).toBe(1);
    expect(overviewRes.body.overview.totalServiceBookings).toBe(1);

    const catRes = await request(app).get('/api/v1/categories');
    expect(catRes.status).toBe(200);
    expect(catRes.body.count).toBe(7);

    const mpRes = await request(app).get('/api/v1/market-prices');
    expect(mpRes.status).toBe(200);
    expect(mpRes.body.count).toBe(4);

    // Malformed JSON and missing token handled cleanly without crashing
    const unauthRes = await request(app).get('/api/v1/orders');
    expect(unauthRes.status).toBe(401);

    const unknownRoute = await request(app).get('/api/v1/nonexistent');
    expect(unknownRoute.status).toBe(404);
  });

  test('Concurrent orders cannot oversell and concurrent failed payment callbacks do not double-restore stock', async () => {
    const farmerReg = await registerUser({
      name: 'Concurrent Farmer',
      role: 'Farmer',
      farmName: 'Atomic Acres',
    });
    const buyerReg = await registerUser({
      name: 'Concurrent Buyer',
      role: 'Consumer/Buyer',
    });

    const prodRes = await request(app)
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${farmerReg.body.token}`)
      .send({
        name: 'Atomic Wheat Grain',
        category: 'Grains',
        price: 60,
        unit: 'kg',
        availableQty: 12,
        location: 'Ludhiana, Punjab',
      });
    const productId = prodRes.body.product._id;

    // Fire 5 concurrent orders of 5 kg each against 12 kg stock -> at most 2 can succeed
    const responses = await Promise.all(
      Array.from({ length: 5 }, (_, idx) =>
        request(app)
          .post('/api/v1/orders')
          .set('Authorization', `Bearer ${buyerReg.body.token}`)
          .send({
            buyerContact: `999990000${idx}`,
            deliveryAddress: '100 Market Road, Pune',
            paymentMethod: 'Cash on Delivery',
            items: [{ productId, qty: 5 }],
          })
      )
    );

    const succeeded = responses.filter((r) => r.status === 201);
    const rejected = responses.filter((r) => r.status === 400);

    expect(succeeded).toHaveLength(2);
    expect(rejected).toHaveLength(3);
    expect((await Product.findById(productId)).availableQty).toBe(2);

    // Fire two concurrent failed-payment callbacks on one pending COD order -> stock restored only once (+5 => 7)
    const targetOrderId = succeeded[0].body.order._id;
    const [fail1, fail2] = await Promise.all([
      request(app)
        .post(`/api/v1/orders/${targetOrderId}/payment`)
        .set('Authorization', `Bearer ${buyerReg.body.token}`)
        .send({ outcome: 'failed' }),
      request(app)
        .post(`/api/v1/orders/${targetOrderId}/payment`)
        .set('Authorization', `Bearer ${buyerReg.body.token}`)
        .send({ outcome: 'failed' }),
    ]);

    expect(fail1.status).toBe(200);
    expect(fail2.status).toBe(200);
    expect((await Product.findById(productId)).availableQty).toBe(7);
    const failedConcurrentOrder = await Order.findById(targetOrderId);
    expect(failedConcurrentOrder.paymentStatus).toBe('failed');
    expect(failedConcurrentOrder.deliveryStatus).toBe('Cancelled');
    expect(failedConcurrentOrder.stockRestored).toBe(true);
    expect(await Order.countDocuments()).toBe(2);
  });

  test('Product CRUD, Digital Quality Passport fields, ownership 403 checks, and pause/moderation visibility', async () => {
    const seedSummary = await runSeed();
    const adminLogin = await request(app).post('/api/v1/auth/login').send({
      identifier: seedSummary.adminEmail,
      password: process.env.ADMIN_PASSWORD || 'ChangeMeAdmin123!',
      expectedRole: 'Admin',
    });
    const adminToken = adminLogin.body.token;

    const ownerFarmer = await registerUser({
      name: 'Owner Farmer',
      role: 'Farmer',
      farmName: 'Sunrise Plot',
    });
    const otherFarmer = await registerUser({
      name: 'Other Farmer',
      role: 'Farmer',
      farmName: 'Moonlight Plot',
    });
    const buyer = await registerUser({ name: 'Checker Buyer', role: 'Consumer/Buyer' });

    // RBAC: non-provider cannot create service; non-admin cannot access admin overview
    const forbidService = await request(app)
      .post('/api/v1/services')
      .set('Authorization', `Bearer ${buyer.body.token}`)
      .send({
        serviceCategory: 'Tractor Rental',
        serviceName: 'Unauthorized Tractor',
        rate: '₹900/hr',
        location: 'Pune',
      });
    expect(forbidService.status).toBe(403);

    const forbidAdmin = await request(app)
      .get('/api/v1/admin/overview')
      .set('Authorization', `Bearer ${ownerFarmer.body.token}`);
    expect(forbidAdmin.status).toBe(403);

    // Invalid password returns 401
    const badLogin = await request(app).post('/api/v1/auth/login').send({
      identifier: ownerFarmer.body.user.email,
      password: 'WrongPassword999!',
    });
    expect(badLogin.status).toBe(401);
    expect(badLogin.body.ok).toBe(false);

    // Create product with Digital Quality Passport fields
    const createdRes = await request(app)
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${ownerFarmer.body.token}`)
      .send({
        name: 'Organic Finger Millet',
        category: 'Grains',
        price: 75,
        unit: 'kg',
        availableQty: 150,
        minOrderQty: 5,
        qualityGrade: 'A',
        harvestDate: '2026-12-10',
        location: 'Hassan, Karnataka',
        qualityInfo: '11% moisture, sun-cured, residue-free',
        images: ['/images/prod-basmati.jpg', '/images/hero-farm.jpg'],
        description: 'Stone-cleaned ragi millet grain.',
      });
    expect(createdRes.status).toBe(201);
    const productId = createdRes.body.product._id;

    // GET /:id returns Digital Quality Passport fields
    const detailRes = await request(app).get(`/api/v1/products/${productId}`);
    expect(detailRes.status).toBe(200);
    expect(detailRes.body.product.qualityGrade).toBe('A');
    expect(detailRes.body.product.harvestDate).toBe('2026-12-10');
    expect(detailRes.body.product.qualityInfo).toContain('11% moisture');
    expect(detailRes.body.product.images).toHaveLength(2);

    // Another Farmer cannot update or delete owner's product (403)
    const hijackPatch = await request(app)
      .patch(`/api/v1/products/${productId}`)
      .set('Authorization', `Bearer ${otherFarmer.body.token}`)
      .send({ price: 1 });
    expect(hijackPatch.status).toBe(403);

    const hijackDelete = await request(app)
      .delete(`/api/v1/products/${productId}`)
      .set('Authorization', `Bearer ${otherFarmer.body.token}`);
    expect(hijackDelete.status).toBe(403);

    // Owner updates price & adds extra stock via addQty without overwriting omitted fields
    const ownerPatch = await request(app)
      .patch(`/api/v1/products/${productId}`)
      .set('Authorization', `Bearer ${ownerFarmer.body.token}`)
      .send({ price: 80, addQty: 30 });
    expect(ownerPatch.status).toBe(200);
    expect(ownerPatch.body.product.price).toBe(80);
    expect(ownerPatch.body.product.availableQty).toBe(180);
    expect(ownerPatch.body.product.minOrderQty).toBe(5);
    expect(ownerPatch.body.product.description).toBe('Stone-cleaned ragi millet grain.');

    const pauseRes = await request(app)
      .patch(`/api/v1/products/${productId}/status`)
      .set('Authorization', `Bearer ${ownerFarmer.body.token}`);
    expect(pauseRes.status).toBe(200);
    expect(pauseRes.body.product.status).toBe('paused');

    const publicActive = await request(app).get('/api/v1/products');
    expect(publicActive.body.products.some((p) => p._id === productId)).toBe(false);

    // Resume then Flag by Admin hides from public listing as well
    await request(app)
      .patch(`/api/v1/products/${productId}/status`)
      .set('Authorization', `Bearer ${ownerFarmer.body.token}`);
    const flagRes = await request(app)
      .patch(`/api/v1/admin/products/${productId}/moderate`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ moderationStatus: 'Flagged' });
    expect(flagRes.status).toBe(200);
    expect(flagRes.body.product.moderationStatus).toBe('Flagged');

    const publicAfterFlag = await request(app).get('/api/v1/products');
    expect(publicAfterFlag.body.products.some((p) => p._id === productId)).toBe(false);

    // Owner deletes product -> removed from DB
    const delRes = await request(app)
      .delete(`/api/v1/products/${productId}`)
      .set('Authorization', `Bearer ${ownerFarmer.body.token}`);
    expect(delRes.status).toBe(200);
    expect(await Product.findById(productId)).toBeNull();

    // Admin deactivates otherFarmer -> login returns 403
    const deactRes = await request(app)
      .patch(`/api/v1/admin/users/${otherFarmer.body.user._id}/status`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(deactRes.status).toBe(200);
    expect(deactRes.body.user.accountStatus).toBe('Deactivated');

    const deactLogin = await request(app).post('/api/v1/auth/login').send({
      identifier: otherFarmer.body.user.email,
      password: 'Password123!',
    });
    expect(deactLogin.status).toBe(403);
  });

  test('Order delivery stage progression and harvest reservation cancellation restore inventory accurately', async () => {
    const farmer = await registerUser({
      name: 'Stage Farmer',
      role: 'Farmer',
      farmName: 'Stage Orchards',
    });
    const buyer = await registerUser({ name: 'Stage Buyer', role: 'Consumer/Buyer' });

    const prod = await request(app)
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${farmer.body.token}`)
      .send({
        name: 'Fresh Red Onions',
        category: 'Vegetables',
        price: 36,
        unit: 'kg',
        availableQty: 40,
        location: 'Lasalgaon, Maharashtra',
      });
    const productId = prod.body.product._id;

    const orderRes = await request(app)
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${buyer.body.token}`)
      .send({
        buyerContact: '9876543210',
        deliveryAddress: '12 FC Road, Pune',
        paymentMethod: 'Demo UPI',
        items: [{ productId, qty: 10 }],
      });
    expect(orderRes.status).toBe(201);
    const orderId = orderRes.body.order._id;

    for (const stage of ['Farmer Processing', 'Ready for Dispatch', 'Out for Delivery', 'Delivered']) {
      const stepRes = await request(app)
        .patch(`/api/v1/orders/${orderId}/status`)
        .set('Authorization', `Bearer ${farmer.body.token}`)
        .send({ deliveryStatus: stage });
      expect(stepRes.status).toBe(200);
      expect(stepRes.body.order.deliveryStatus).toBe(stage);
    }

    const finalOrder = await request(app)
      .get(`/api/v1/orders/${orderId}`)
      .set('Authorization', `Bearer ${buyer.body.token}`);
    expect(finalOrder.status).toBe(200);
    expect(finalOrder.body.order.trackingHistory.length).toBeGreaterThanOrEqual(6);

    const finalOrderDb = await Order.findById(orderId);
    expect(finalOrderDb.deliveryStatus).toBe('Delivered');
    expect(finalOrderDb.trackingHistory.length).toBeGreaterThanOrEqual(6);
    expect((await Product.findById(productId)).availableQty).toBe(30);

    // Pre-harvest cancellation restores availableQty
    const harvestRes = await request(app)
      .post('/api/v1/harvests')
      .set('Authorization', `Bearer ${farmer.body.token}`)
      .send({
        crop: 'Summer Alphonso Lot',
        location: 'Ratnagiri',
        expectedDate: '2027-04-01',
        expectedQty: 50,
        unit: 'kg',
        preBookPrice: 400,
      });
    const harvestId = harvestRes.body.harvest._id;

    const resv = await request(app)
      .post(`/api/v1/harvests/${harvestId}/reserve`)
      .set('Authorization', `Bearer ${buyer.body.token}`)
      .send({ contact: '9876543210', quantity: 15, location: 'Pune' });
    expect(resv.status).toBe(201);
    expect(resv.body.harvest.availableQty).toBe(35);

    const cancelResv = await request(app)
      .patch(`/api/v1/harvests/${harvestId}/reservations/${resv.body.reservation._id}`)
      .set('Authorization', `Bearer ${farmer.body.token}`)
      .send({ status: 'Cancelled' });
    expect(cancelResv.status).toBe(200);
    expect(cancelResv.body.harvest.availableQty).toBe(50);
  });

  test('APMC Mandi Price Sync enforces Admin RBAC, falls back cleanly without API key, and deduplicates mocked live upserts', async () => {
    const seedSummary = await runSeed();
    const adminLogin = await request(app).post('/api/v1/auth/login').send({
      identifier: seedSummary.adminEmail,
      password: process.env.ADMIN_PASSWORD || 'ChangeMeAdmin123!',
      expectedRole: 'Admin',
    });
    const adminToken = adminLogin.body.token;

    const buyer = await registerUser({
      name: 'Mandi NonAdmin Buyer',
      role: 'Consumer/Buyer',
    });

    // Non-admin must receive 403
    const forbiddenSync = await request(app)
      .post('/api/v1/market-prices/sync')
      .set('Authorization', `Bearer ${buyer.body.token}`);
    expect(forbiddenSync.status).toBe(403);
    expect(forbiddenSync.body.ok).toBe(false);

    // Unconfigured DATA_GOV_API_KEY triggers graceful fallback without crashing
    const prevKey = process.env.DATA_GOV_API_KEY;
    delete process.env.DATA_GOV_API_KEY;
    try {
      const fallbackRes = await request(app)
        .post('/api/v1/market-prices/sync')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(fallbackRes.status).toBe(200);
      expect(fallbackRes.body.ok).toBe(true);
      expect(fallbackRes.body.mode).toBe('fallback');
      expect(fallbackRes.body.synced).toBe(0);
      expect(fallbackRes.body.reason).toMatch(/DATA_GOV_API_KEY/i);

      // Mocked global.fetch returns deterministic AGMARKNET payload -> live upsert
      process.env.DATA_GOV_API_KEY = 'test-mock-agmarknet-key';
      const fetchSpy = jest.spyOn(global, 'fetch').mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({
          records: [
            {
              state: 'Maharashtra',
              district: 'Nashik',
              market: 'Lasalgaon',
              commodity: 'Onion',
              arrival_date: '17/12/2026',
              min_price: '1800',
              max_price: '2450',
              modal_price: '2150',
            },
            {
              state: 'Karnataka',
              district: 'Kolar',
              market: 'Kolar APMC',
              commodity: 'Tomato',
              arrival_date: '17/12/2026',
              min_price: '2000',
              max_price: '2600',
              modal_price: '2300',
            },
          ],
        }),
      });

      try {
        const liveFirst = await request(app)
          .post('/api/v1/market-prices/sync')
          .set('Authorization', `Bearer ${adminToken}`);
        expect(liveFirst.status).toBe(200);
        expect(liveFirst.body.mode).toBe('live');
        expect(liveFirst.body.inserted).toBe(2);
        expect(liveFirst.body.updated).toBe(0);
        expect(fetchSpy).toHaveBeenCalledTimes(1);

        // Re-running sync on same day must update in-place without duplicates
        const liveSecond = await request(app)
          .post('/api/v1/market-prices/sync')
          .set('Authorization', `Bearer ${adminToken}`);
        expect(liveSecond.status).toBe(200);
        expect(liveSecond.body.mode).toBe('live');
        expect(liveSecond.body.inserted).toBe(0);
        expect(liveSecond.body.updated).toBe(2);

        const liveDocs = await MarketPrice.find({ dataType: 'Live APMC Feed' });
        expect(liveDocs).toHaveLength(2);
        const onionDoc = liveDocs.find((d) => d.commodity === 'Onion');
        expect(onionDoc.state).toBe('Maharashtra');
        expect(onionDoc.district).toBe('Nashik');
        expect(onionDoc.modalPrice).toBe(2150);
        expect(onionDoc.priceHistory).toHaveLength(1);
        expect(onionDoc.syncedAt).toBeInstanceOf(Date);

        // Query filters on GET /api/v1/market-prices
        const filteredLive = await request(app)
          .get('/api/v1/market-prices')
          .query({ dataType: 'Live APMC Feed', commodity: 'Onion' });
        expect(filteredLive.status).toBe(200);
        expect(filteredLive.body.count).toBe(1);
        expect(filteredLive.body.marketPrices[0].market).toBe('Lasalgaon');
      } finally {
        fetchSpy.mockRestore();
      }
    } finally {
      if (prevKey !== undefined) {
        process.env.DATA_GOV_API_KEY = prevKey;
      } else {
        delete process.env.DATA_GOV_API_KEY;
      }
    }
  });

  test('Buyer order cancellation requests hold inventory until Farmer verifies, then atomically restore product quantity', async () => {
    const ownerFarmer = await registerUser({
      name: 'Cancel Verify Farmer',
      role: 'Farmer',
      farmName: 'Verify Farms',
    });
    const otherFarmer = await registerUser({
      name: 'Unrelated Farmer',
      role: 'Farmer',
      farmName: 'Other Farms',
    });
    const buyer = await registerUser({
      name: 'Cancel Request Buyer',
      role: 'Consumer/Buyer',
    });

    const prodRes = await request(app)
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${ownerFarmer.body.token}`)
      .send({
        name: 'Verify Harvest Carrots',
        category: 'Vegetables',
        price: 40,
        unit: 'kg',
        availableQty: 50,
        location: 'Ooty, Tamil Nadu',
      });
    expect(prodRes.status).toBe(201);
    const productId = prodRes.body.product._id;

    // Order 10 kg -> stock drops 50 -> 40
    const orderRes = await request(app)
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${buyer.body.token}`)
      .send({
        buyerContact: '9876543210',
        deliveryAddress: '10 Anna Salai, Chennai',
        paymentMethod: 'Demo UPI',
        items: [{ productId, qty: 10 }],
      });
    expect(orderRes.status).toBe(201);
    const orderId = orderRes.body.order._id;
    expect((await Product.findById(productId)).availableQty).toBe(40);

    // Buyer requests cancellation -> pending verification; stock stays 40
    const cancelReq = await request(app)
      .post(`/api/v1/orders/${orderId}/cancel`)
      .set('Authorization', `Bearer ${buyer.body.token}`)
      .send({ reason: 'Changed delivery schedule' });
    expect(cancelReq.status).toBe(200);
    expect(cancelReq.body.order.cancellationStatus).toBe('Pending Farmer Verification');
    expect(cancelReq.body.order.stockRestored).toBe(false);
    expect((await Product.findById(productId)).availableQty).toBe(40);

    // Buyer or unrelated farmer cannot verify cancellation
    const buyerVerifyAttempt = await request(app)
      .patch(`/api/v1/orders/${orderId}/cancel-verify`)
      .set('Authorization', `Bearer ${buyer.body.token}`)
      .send({ decision: 'approve' });
    expect(buyerVerifyAttempt.status).toBe(403);

    const unrelatedVerifyAttempt = await request(app)
      .patch(`/api/v1/orders/${orderId}/cancel-verify`)
      .set('Authorization', `Bearer ${otherFarmer.body.token}`)
      .send({ decision: 'approve' });
    expect(unrelatedVerifyAttempt.status).toBe(403);

    // Farmer rejects first cancellation request -> stock stays 40
    const rejectVerify = await request(app)
      .patch(`/api/v1/orders/${orderId}/cancel-verify`)
      .set('Authorization', `Bearer ${ownerFarmer.body.token}`)
      .send({ decision: 'reject', note: 'Already packed for dispatch' });
    expect(rejectVerify.status).toBe(200);
    expect(rejectVerify.body.order.cancellationStatus).toBe('Rejected');
    expect(rejectVerify.body.order.deliveryStatus).toBe('Payment Confirmed');
    expect((await Product.findById(productId)).availableQty).toBe(40);

    // Place second order of 10 kg -> 40 -> 30, buyer cancels, farmer approves -> restores back to 40
    const order2 = await request(app)
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${buyer.body.token}`)
      .send({
        buyerContact: '9876543210',
        deliveryAddress: '10 Anna Salai, Chennai',
        paymentMethod: 'Demo Card',
        items: [{ productId, qty: 10 }],
      });
    expect(order2.status).toBe(201);
    const order2Id = order2.body.order._id;
    expect((await Product.findById(productId)).availableQty).toBe(30);

    await request(app)
      .post(`/api/v1/orders/${order2Id}/cancel`)
      .set('Authorization', `Bearer ${buyer.body.token}`)
      .send({ reason: 'Ordered twice by mistake' });
    expect((await Product.findById(productId)).availableQty).toBe(30);

    const approveVerify = await request(app)
      .patch(`/api/v1/orders/${order2Id}/cancel-verify`)
      .set('Authorization', `Bearer ${ownerFarmer.body.token}`)
      .send({ decision: 'approve' });
    expect(approveVerify.status).toBe(200);
    expect(approveVerify.body.order.deliveryStatus).toBe('Cancelled');
    expect(approveVerify.body.order.cancellationStatus).toBe('Approved');
    expect(approveVerify.body.order.stockRestored).toBe(true);
    expect((await Product.findById(productId)).availableQty).toBe(40);

    // Second approval attempt cannot double-restore stock
    const repeatVerify = await request(app)
      .patch(`/api/v1/orders/${order2Id}/cancel-verify`)
      .set('Authorization', `Bearer ${ownerFarmer.body.token}`)
      .send({ decision: 'approve' });
    expect(repeatVerify.status).toBe(400);
    expect((await Product.findById(productId)).availableQty).toBe(40);
  });

  test('Wholesaler accounts receive auto-derived or explicit wholesale pricing lower than customer retail pricing', async () => {
    const farmer = await registerUser({
      name: 'Wholesale Tier Farmer',
      role: 'Farmer',
      farmName: 'Bulk Harvest Estate',
    });
    const buyer = await registerUser({
      name: 'Regular Retail Customer',
      role: 'Consumer/Buyer',
    });
    const wholesaler = await registerUser({
      name: 'Wholesale Trade Account',
      role: 'Retailer/Wholesaler',
    });

    // Publish without explicit wholesaleRate -> backend auto-computes 15% bulk discount (100 -> 85)
    const prodRes = await request(app)
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${farmer.body.token}`)
      .send({
        name: 'Bulk Export Onions',
        category: 'Vegetables',
        price: 100,
        unit: 'kg',
        availableQty: 200,
        location: 'Nashik, Maharashtra',
      });
    expect(prodRes.status).toBe(201);
    expect(prodRes.body.product.price).toBe(100);
    expect(prodRes.body.product.wholesaleRate).toBe(85);
    expect(prodRes.body.product.minOrderQty).toBe(1);
    expect(prodRes.body.product.minBulkQty).toBe(10);
    const productId = prodRes.body.product._id;

    // Customer pays retail price (100 * 10 = 1000)
    const customerOrder = await request(app)
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${buyer.body.token}`)
      .send({
        buyerContact: '9876543210',
        deliveryAddress: '10 MG Road, Pune',
        paymentMethod: 'Demo UPI',
        items: [{ productId, qty: 10 }],
      });
    expect(customerOrder.status).toBe(201);
    expect(customerOrder.body.order.items[0].price).toBe(100);
    expect(customerOrder.body.order.subtotal).toBe(1000);

    // Wholesaler ordering below minBulkQty (5 < 10) is rejected with 400
    const belowWholesaleMin = await request(app)
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${wholesaler.body.token}`)
      .send({
        buyerContact: '9876500001',
        deliveryAddress: 'APMC Trade Yard, Mumbai',
        paymentMethod: 'Demo UPI',
        items: [{ productId, qty: 5 }],
      });
    expect(belowWholesaleMin.status).toBe(400);

    // Wholesaler ordering >= minBulkQty pays wholesaleRate (85 * 10 = 850)
    const wholesaleOrder = await request(app)
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${wholesaler.body.token}`)
      .send({
        buyerContact: '9876500001',
        deliveryAddress: 'APMC Trade Yard, Mumbai',
        paymentMethod: 'Demo UPI',
        items: [{ productId, qty: 10 }],
      });
    expect(wholesaleOrder.status).toBe(201);
    expect(wholesaleOrder.body.order.items[0].price).toBe(85);
    expect(wholesaleOrder.body.order.subtotal).toBe(850);
  });
});

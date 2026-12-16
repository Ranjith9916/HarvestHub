const request = require('supertest');
const app = require('../src/app');
const { Product } = require('../src/models/Product');
const { User } = require('../src/models/User');
const { runSeed } = require('../src/utils/seed');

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

    const failTransition = await request(app)
      .post(`/api/v1/orders/${codOrder.body.order._id}/payment`)
      .set('Authorization', `Bearer ${buyerReg.body.token}`)
      .send({ outcome: 'failed' });
    expect(failTransition.status).toBe(200);
    expect(failTransition.body.order.paymentStatus).toBe('failed');
    expect((await Product.findById(productId)).availableQty).toBe(40);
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
  });
});

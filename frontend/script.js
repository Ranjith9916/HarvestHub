// HarvestHub JavaScript

document.addEventListener('DOMContentLoaded', function() {
    // Smooth scroll for anchor links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function(e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });

    // Navbar scroll effect
    const navbar = document.querySelector('.navbar');
    let lastScroll = 0;
    
    window.addEventListener('scroll', function() {
        const currentScroll = window.pageYOffset;
        
        if (currentScroll > 100) {
            navbar.style.boxShadow = 'var(--shadow-md)';
            navbar.style.background = 'rgba(255, 255, 255, 0.98)';
        } else {
            navbar.style.boxShadow = 'var(--shadow-sm)';
            navbar.style.background = 'var(--white)';
        }
        
        lastScroll = currentScroll;
    });

    // Product card hover effects
    const productCards = document.querySelectorAll('.product-card');
    productCards.forEach(card => {
        card.addEventListener('mouseenter', function() {
            this.style.transform = 'translateY(-8px)';
            this.style.boxShadow = 'var(--shadow-lg)';
        });
        
        card.addEventListener('mouseleave', function() {
            this.style.transform = 'translateY(0)';
            this.style.boxShadow = 'var(--shadow-sm)';
        });
    });

    // Category card click
    const categoryCards = document.querySelectorAll('.category-card');
    categoryCards.forEach(card => {
        card.addEventListener('click', function() {
            const category = this.getAttribute('onclick').match(/'([^']+)'/)[1];
            filterCategory(category);
        });
    });

    // Add to cart functionality
    const cartButtons = document.querySelectorAll('.btn-cart');
    let cartCount = 2;
    const cartCountElement = document.querySelector('.cart-count');
    
    cartButtons.forEach(button => {
        button.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            cartCount++;
            cartCountElement.textContent = cartCount;
            
            // Animation
            cartCountElement.style.transform = 'scale(1.5)';
            setTimeout(() => {
                cartCountElement.style.transform = 'scale(1)';
            }, 200);
        });
    });

    // Form focus effects
    const buttons = document.querySelectorAll('.btn-primary, .btn-secondary, .btn-view, .btn-cart, .btn-join, .btn-prebook, .btn-login, .btn-register');
    buttons.forEach(btn => {
        btn.addEventListener('focus', function() {
            this.style.outline = '3px solid rgba(102, 187, 106, 0.4)';
        });
        btn.addEventListener('blur', function() {
            this.style.outline = 'none';
        });
    });

    // Intersection Observer for animations
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.style.opacity = '1';
                entry.target.style.transform = 'translateY(0)';
            }
        });
    }, observerOptions);

    // Apply animation to sections
    const animatedElements = document.querySelectorAll('.product-card, .farmer-card, .service-card, .why-card, .group-buy-card, .harvest-card');
    animatedElements.forEach(el => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(30px)';
        el.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
        observer.observe(el);
    });

    // Search functionality (placeholder)
    function initializeSearch() {
        // Search will be implemented when search input is added
        console.log('Search functionality ready');
    }

    initializeSearch();
});

// Category filter function
function filterCategory(category) {
    console.log('Filtering by:', category);
    // In a real app, this would filter products or navigate to category page
    const productsSection = document.getElementById('products');
    if (productsSection) {
        productsSection.scrollIntoView({ behavior: 'smooth' });
    }
    // Highlight selected category
    document.querySelectorAll('.category-card').forEach(card => {
        card.style.border = '2px solid transparent';
    });
    const selectedCard = document.querySelector(`.category-card[onclick*="${category}"]`);
    if (selectedCard) {
        selectedCard.style.border = '2px solid var(--fresh-green)';
    }
}

// Utility functions
function formatPrice(price) {
    return '$' + price.toFixed(2);
}

function formatQuantity(quantity) {
    return quantity + 'kg';
}

// Export for module usage (if needed)
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { filterCategory, formatPrice, formatQuantity };
}
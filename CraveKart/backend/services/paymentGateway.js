const crypto = require('crypto');

function isMockPaymentAllowed() {
  const env = String(process.env.NODE_ENV || 'development').trim().toLowerCase();
  const allowDemo = String(process.env.ALLOW_DEMO_PAYMENTS || '').trim().toLowerCase() === 'true';
  return env !== 'production' || allowDemo;
}

function generateMockTransactionId() {
  return `DEMO-TXN-${Date.now().toString().slice(-6)}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
}

const mockAdapter = {
  provider: 'mock',
  async createSession(order) {
    if (!isMockPaymentAllowed()) {
      const err = new Error('Simulated demo payments are disabled in the production environment.');
      err.status = 403;
      throw err;
    }
    return {
      orderId: order.id,
      cafeName: order.cafeName,
      amount: Number(order.bill?.grandTotal || 0),
      currency: 'INR',
      paymentStatus: order.paymentStatus,
      orderStatus: order.status,
      provider: 'mock',
      isMockPayment: true,
      mode: 'DEMO',
      environment: process.env.NODE_ENV || 'development',
      notice: 'Demo Payment Mode – No real money is charged',
    };
  },

  async processPayment({ order, outcome }) {
    if (!isMockPaymentAllowed()) {
      const err = new Error('Simulated demo payments are disabled in the production environment.');
      err.status = 403;
      throw err;
    }
    if (!['SUCCESS', 'FAILED'].includes(outcome)) {
      const err = new Error('Outcome must be explicitly chosen as SUCCESS or FAILED.');
      err.status = 400;
      throw err;
    }

    return {
      provider: 'mock',
      isMockPayment: true,
      status: outcome,
      amountVerified: Number(order.bill?.grandTotal || 0),
      transactionId: outcome === 'SUCCESS' ? generateMockTransactionId() : '',
    };
  },
};

function getPaymentAdapter(provider = 'mock') {
  if (provider === 'mock') return mockAdapter;
  throw new Error(`Unsupported payment provider: ${provider}`);
}

module.exports = {
  isMockPaymentAllowed,
  getPaymentAdapter,
};

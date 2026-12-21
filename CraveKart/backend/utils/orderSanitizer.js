const crypto = require('crypto');

const generateOrderId = () => `CK-${crypto.randomInt(100000, 1000000)}`;
const generateOtp = () => String(crypto.randomInt(1000, 10000));

/**
 * Strips deliveryOtp from any non-student or non-owning viewer and masks mystery box
 * contents until delivered for students.
 */
const sanitizeOrderForViewer = (orderDoc, viewerRole, viewerUserId = '') => {
  if (!orderDoc) return orderDoc;
  const obj = orderDoc.toObject ? orderDoc.toObject() : { ...orderDoc };

  const isOwningStudent =
    viewerRole === 'student' && viewerUserId && String(obj.studentId) === String(viewerUserId);
  if (!isOwningStudent) {
    delete obj.deliveryOtp;
  }

  if (obj.isMysteryBox && obj.status !== 'delivered' && viewerRole === 'student') {
    obj.items = (obj.items || []).map((_, idx) => ({
      name: `Mystery Item #${idx + 1} (Reveals on Delivery!)`,
      quantity: 1,
    }));
  }

  return obj;
};

module.exports = {
  generateOrderId,
  generateOtp,
  sanitizeOrderForViewer,
};

const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const User = require('./models/User');
const Order = require('./models/Order');
const Cafe = require('./models/Cafe');
const CommunityMessage = require('./models/CommunityMessage');

let ioInstance = null;

const initSocket = (httpServer) => {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: process.env.CLIENT_URL
        ? process.env.CLIENT_URL.split(',').map((v) => v.trim())
        : true,
      credentials: true
    }
  });

  ioInstance.use(async (socket, next) => {
    try {
      const rawToken =
        socket.handshake.auth?.token ||
        (socket.handshake.headers?.authorization || '').replace(/^Bearer\s+/i, '');

      if (!rawToken) {
        return next(new Error('Authentication required.'));
      }

      const decoded = jwt.verify(rawToken, process.env.JWT_SECRET);
      const user = await User.findById(decoded.userId).select('_id name email role cafeSlugId');
      if (!user) {
        return next(new Error('Invalid user account.'));
      }

      socket.user = {
        id: user._id.toString(),
        userId: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
        cafeSlugId: user.cafeSlugId || ''
      };
      next();
    } catch (err) {
      next(new Error('Invalid or expired socket token.'));
    }
  });

  ioInstance.on('connection', (socket) => {
    socket.join(`user_${socket.user.id}`);
    if (socket.user.role === 'admin') {
      socket.join('admin_room');
    }
    if (socket.user.role === 'volunteer') {
      socket.join('volunteers_room');
    }
    if (socket.user.role === 'cafe_owner' && socket.user.cafeSlugId) {
      socket.join(`cafe_${socket.user.cafeSlugId}`);
    }

    const joinResaleRoom = () => {
      socket.join('campus_resale');
      socket.emit('joined', { room: 'campus_resale' });
    };
    socket.on('join:resale', joinResaleRoom);
    socket.on('join_resale_feed', joinResaleRoom);

    socket.on('join:community', ({ roomId } = {}) => {
      const cleanRoomId = String(roomId || '').trim();
      if (!CommunityMessage.ALLOWED_ROOMS.includes(cleanRoomId)) {
        return socket.emit('socket:error', { message: 'Invalid community room.' });
      }
      const room = `community_${cleanRoomId}`;
      socket.join(room);
      return socket.emit('joined', { room });
    });

    socket.on('leave:community', ({ roomId } = {}) => {
      const cleanRoomId = String(roomId || '').trim();
      if (!CommunityMessage.ALLOWED_ROOMS.includes(cleanRoomId)) {
        return socket.emit('socket:error', { message: 'Invalid community room.' });
      }
      socket.leave(`community_${cleanRoomId}`);
      return undefined;
    });

    socket.on('join:order', async ({ orderId } = {}) => {
      try {
        if (!orderId) return;
        const order = await Order.findOne({ id: String(orderId) });
        if (!order) return socket.emit('socket:error', { message: 'Order not found.' });

        const isStudentOwner =
          socket.user.role === 'student' && order.studentId === socket.user.id;
        const isAssignedVolunteer =
          socket.user.role === 'volunteer' &&
          Boolean(order.volunteer?.id) &&
          order.volunteer.id === socket.user.id;
        const isAdmin = socket.user.role === 'admin';

        let isCafeOwner = false;
        if (socket.user.role === 'cafe_owner') {
          const conditions = [{ slugId: order.cafeId }];
          if (/^[0-9a-fA-F]{24}$/.test(order.cafeId)) {
            conditions.push({ _id: order.cafeId });
          }
          const ownedCafe = await Cafe.findOne({
            owner: socket.user.id,
            $or: conditions,
          }).select('_id');
          isCafeOwner = Boolean(ownedCafe);
        }

        if (!isStudentOwner && !isAssignedVolunteer && !isCafeOwner && !isAdmin) {
          return socket.emit('socket:error', { message: 'Access denied for this order room.' });
        }

        const room = `order_${order.id}`;
        socket.join(room);
        socket.emit('joined', { room });
      } catch (e) {
        socket.emit('socket:error', { message: 'Could not join order room.' });
      }
    });

    socket.on('join:cafe', async ({ cafeId } = {}) => {
      try {
        if (!cafeId) return;
        if (!['cafe_owner', 'admin'].includes(socket.user.role)) {
          return socket.emit('socket:error', { message: 'Only cafe staff can join cafe rooms.' });
        }

        const cleanCafeId = String(cafeId).trim();
        if (socket.user.role === 'cafe_owner') {
          const conditions = [{ slugId: cleanCafeId }];
          if (/^[0-9a-fA-F]{24}$/.test(cleanCafeId)) {
            conditions.push({ _id: cleanCafeId });
          }
          const cafe = await Cafe.findOne({
            owner: socket.user.id,
            $or: conditions,
          }).select('_id');
          if (!cafe) {
            return socket.emit('socket:error', { message: 'Not authorized for this cafe.' });
          }
        }

        const room = `cafe_${cleanCafeId}`;
        socket.join(room);
        socket.emit('joined', { room });
      } catch (e) {
        socket.emit('socket:error', { message: 'Could not join cafe room.' });
      }
    });

    socket.on('driver:location', async ({ orderId, lat, lng, heading } = {}) => {
      try {
        if (!orderId) return;
        if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
          return;
        }
        if (!['volunteer', 'admin'].includes(socket.user.role)) return;

        const order = await Order.findOne({ id: String(orderId) }).select('id volunteer');
        if (!order) return;
        if (
          socket.user.role === 'volunteer' &&
          (!order.volunteer?.id || order.volunteer.id !== socket.user.id)
        ) {
          return;
        }

        ioInstance.to(`order_${order.id}`).emit('driver:location', {
          orderId: order.id,
          lat,
          lng,
          heading: Number.isFinite(heading) ? heading : 0,
          updatedAt: new Date().toISOString()
        });
      } catch (e) {
        socket.emit('socket:error', { message: 'Could not update location.' });
      }
    });
  });

  return ioInstance;
};

const getIO = () => ioInstance;

module.exports = { initSocket, getIO };

import Conversation from '../models/Conversation.js';
import Message from '../models/Message.js';

/**
 * Socket.IO Real-Time Chat Handler
 */
export const initializeChatSockets = (io) => {
  io.on('connection', (socket) => {
    console.log(`⚡ Socket Client Connected: ${socket.id}`);

    // Join conversation room
    socket.on('join_conversation', ({ conversationId, userId }) => {
      const room = `conversation_${conversationId}`;
      socket.join(room);
      console.log(`👤 User ${userId} joined socket room: ${room}`);
    });

    // Send real-time message
    socket.on('send_message', async ({ conversationId, senderId, body, text, attachments }) => {
      try {
        const messageText = body || text;
        if (!conversationId || !senderId || !messageText) return;

        // Save Message in Database
        const message = await Message.create({
          conversationId,
          senderId,
          text: messageText,
          attachments: attachments || [],
          readBy: [senderId],
        });

        // Update Conversation lastMessage timestamp
        await Conversation.findByIdAndUpdate(conversationId, {
          lastMessage: message.text,
          lastMessageAt: new Date(),
        });

        const room = `conversation_${conversationId}`;

        // Broadcast real-time message event to room members
        io.to(room).emit('receive_message', {
          _id: message._id,
          conversationId,
          senderId,
          body: message.text,
          text: message.text,
          createdAt: message.createdAt,
        });

        console.log(`💬 Message broadcasted to ${room}: "${message.text.substring(0, 30)}..."`);
      } catch (error) {
        console.error('Socket send_message Error:', error);
        socket.emit('error', { message: 'Failed to deliver message.' });
      }
    });

    // Typing indicator
    socket.on('typing', ({ conversationId, userId, isTyping }) => {
      socket.to(`conversation_${conversationId}`).emit('user_typing', { userId, isTyping });
    });

    socket.on('disconnect', () => {
      console.log(`🔌 Socket Client Disconnected: ${socket.id}`);
    });
  });
};

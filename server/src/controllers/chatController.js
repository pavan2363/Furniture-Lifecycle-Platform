import Conversation from '../models/Conversation.js';
import Message from '../models/Message.js';
import Furniture from '../models/Furniture.js';

/**
 * @desc    Get user's active conversations
 * @route   GET /api/v1/conversations
 * @access  Private (Protected)
 */
export const getConversations = async (req, res) => {
  try {
    const conversations = await Conversation.find({
      participants: req.user._id,
    })
      .populate('furnitureId', 'title images actionType status price')
      .populate('participants', 'name email avatarUrl role')
      .sort({ updatedAt: -1 });

    return res.status(200).json({
      success: true,
      data: conversations,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch conversations.',
      error: error.message,
    });
  }
};

/**
 * @desc    Start or find conversation for a furniture listing
 * @route   POST /api/v1/conversations
 * @access  Private (Protected)
 */
export const startConversation = async (req, res) => {
  try {
    const { furnitureId, recipientId } = req.body;

    if (!furnitureId || !recipientId) {
      return res.status(400).json({
        success: false,
        message: 'furnitureId and recipientId are required.',
      });
    }

    let conversation = await Conversation.findOne({
      furnitureId,
      participants: { $all: [req.user._id, recipientId] },
    });

    if (!conversation) {
      conversation = await Conversation.create({
        furnitureId,
        participants: [req.user._id, recipientId],
      });
    }

    return res.status(200).json({
      success: true,
      data: conversation,
    });
  } catch (error) {
    console.error('Start Conversation Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to initialize conversation.',
      error: error.message,
    });
  }
};

/**
 * @desc    Get message history for a conversation
 * @route   GET /api/v1/conversations/:id/messages
 * @access  Private (Protected)
 */
export const getMessages = async (req, res) => {
  try {
    const messages = await Message.find({ conversationId: req.params.id })
      .populate('senderId', 'name avatarUrl role')
      .sort({ createdAt: 1 });

    return res.status(200).json({
      success: true,
      data: messages,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch messages.',
      error: error.message,
    });
  }
};

/**
 * @desc    Post a message (HTTP REST Fallback)
 * @route   POST /api/v1/conversations/messages
 * @access  Private (Protected)
 */
export const postMessage = async (req, res) => {
  try {
    const { conversationId, body, text } = req.body;

    const messageText = body || text;
    if (!conversationId || !messageText) {
      return res.status(400).json({
        success: false,
        message: 'conversationId and body/text are required.',
      });
    }

    const message = await Message.create({
      conversationId,
      senderId: req.user._id,
      text: messageText,
      readBy: [req.user._id],
    });

    await Conversation.findByIdAndUpdate(conversationId, {
      lastMessage: message.text,
      lastMessageAt: new Date(),
    });

    return res.status(201).json({
      success: true,
      data: message,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to post message.',
      error: error.message,
    });
  }
};

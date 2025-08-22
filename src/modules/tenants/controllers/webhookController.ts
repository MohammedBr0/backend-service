import { Request, Response } from 'express';
import webhookService from '../../../services/webhookService';
import { AppError } from '../../../utils/AppError';

interface WebhookRequest extends Request {
  params: {
    id?: string;
    deliveryId?: string;
  };
  body: any;
  query: any;
  currentUser: any;
  currentUserProfile: any;
}

interface WebhookResponse extends Response {
  // Add any response-specific properties if needed
}

/**
 * Create a new webhook
 */
export const createWebhook = async (req: WebhookRequest, res: WebhookResponse): Promise<void> => {
  try {
    const webhookData = req.body;
    const currentUser = req.currentUser;

    // Validate required fields
    if (!webhookData.name || !webhookData.url || !webhookData.events) {
      res.status(400).json({
        error: 'Name, URL, and events are required',
        code: 'MISSING_REQUIRED_FIELDS'
      });
      return;
    }

    const webhook = await webhookService.createWebhook(currentUser.tenant.id, webhookData);

    res.status(201).json({
      success: true,
      message: 'Webhook created successfully',
      data: webhook
    });
  } catch (err: any) {
    console.error('Create webhook error:', err);
    
    if (err instanceof AppError) {
      res.status(err.statusCode).json({
        error: err.message,
        code: err.code || 'WEBHOOK_CREATION_FAILED'
      });
    } else {
      res.status(500).json({
        error: 'Failed to create webhook',
        code: 'INTERNAL_SERVER_ERROR',
        message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
      });
    }
  }
};

/**
 * Get all webhooks for the current tenant
 */
export const getWebhooks = async (req: WebhookRequest, res: WebhookResponse): Promise<void> => {
  try {
    const currentUser = req.currentUser;
    
    const webhooks = await webhookService.getWebhooks(currentUser.tenant.id);

    res.status(200).json({
      success: true,
      message: 'Webhooks retrieved successfully',
      data: webhooks
    });
  } catch (err: any) {
    console.error('Get webhooks error:', err);
    
    if (err instanceof AppError) {
      res.status(err.statusCode).json({
        error: err.message,
        code: err.code || 'WEBHOOK_RETRIEVAL_FAILED'
      });
    } else {
      res.status(500).json({
        error: 'Failed to retrieve webhooks',
        code: 'INTERNAL_SERVER_ERROR',
        message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
      });
    }
  }
};

/**
 * Get a specific webhook by ID
 */
export const getWebhookById = async (req: WebhookRequest, res: WebhookResponse): Promise<void> => {
  try {
    const { id } = req.params;
    const currentUser = req.currentUser;

    if (!id) {
      res.status(400).json({
        error: 'Webhook ID is required',
        code: 'MISSING_WEBHOOK_ID'
      });
      return;
    }

    const webhook = await webhookService.getWebhookById(id, currentUser.tenant.id);

    res.status(200).json({
      success: true,
      message: 'Webhook retrieved successfully',
      data: webhook
    });
  } catch (err: any) {
    console.error('Get webhook by ID error:', err);
    
    if (err instanceof AppError) {
      res.status(err.statusCode).json({
        error: err.message,
        code: err.code || 'WEBHOOK_RETRIEVAL_FAILED'
      });
    } else {
      res.status(500).json({
        error: 'Failed to retrieve webhook',
        code: 'INTERNAL_SERVER_ERROR',
        message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
      });
    }
  }
};

/**
 * Update a webhook
 */
export const updateWebhook = async (req: WebhookRequest, res: WebhookResponse): Promise<void> => {
  try {
    const { id } = req.params;
    const updateData = req.body;
    const currentUser = req.currentUser;

    if (!id) {
      res.status(400).json({
        error: 'Webhook ID is required',
        code: 'MISSING_WEBHOOK_ID'
      });
      return;
    }

    const webhook = await webhookService.updateWebhook(id, currentUser.tenant.id, updateData);

    res.status(200).json({
      success: true,
      message: 'Webhook updated successfully',
      data: webhook
    });
  } catch (err: any) {
    console.error('Update webhook error:', err);
    
    if (err instanceof AppError) {
      res.status(err.statusCode).json({
        error: err.message,
        code: err.code || 'WEBHOOK_UPDATE_FAILED'
      });
    } else {
      res.status(500).json({
        error: 'Failed to update webhook',
        code: 'INTERNAL_SERVER_ERROR',
        message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
      });
    }
  }
};

/**
 * Delete a webhook
 */
export const deleteWebhook = async (req: WebhookRequest, res: WebhookResponse): Promise<void> => {
  try {
    const { id } = req.params;
    const currentUser = req.currentUser;

    if (!id) {
      res.status(400).json({
        error: 'Webhook ID is required',
        code: 'MISSING_WEBHOOK_ID'
      });
      return;
    }

    await webhookService.deleteWebhook(id, currentUser.tenant.id);

    res.status(200).json({
      success: true,
      message: 'Webhook deleted successfully'
    });
  } catch (err: any) {
    console.error('Delete webhook error:', err);
    
    if (err instanceof AppError) {
      res.status(err.statusCode).json({
        error: err.message,
        code: err.code || 'WEBHOOK_DELETION_FAILED'
      });
    } else {
      res.status(500).json({
        error: 'Failed to delete webhook',
        code: 'INTERNAL_SERVER_ERROR',
        message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
      });
    }
  }
};

/**
 * Test a webhook by sending a test payload
 */
export const testWebhook = async (req: WebhookRequest, res: WebhookResponse): Promise<void> => {
  try {
    const { id } = req.params;
    const currentUser = req.currentUser;

    if (!id) {
      res.status(400).json({
        error: 'Webhook ID is required',
        code: 'MISSING_WEBHOOK_ID'
      });
      return;
    }

    await webhookService.testWebhook(id, currentUser.tenant.id);

    res.status(200).json({
      success: true,
      message: 'Test webhook sent successfully'
    });
  } catch (err: any) {
    console.error('Test webhook error:', err);
    
    if (err instanceof AppError) {
      res.status(err.statusCode).json({
        error: err.message,
        code: err.code || 'WEBHOOK_TEST_FAILED'
      });
    } else {
      res.status(500).json({
        error: 'Failed to test webhook',
        code: 'INTERNAL_SERVER_ERROR',
        message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
      });
    }
  }
};

/**
 * Get webhook deliveries
 */
export const getWebhookDeliveries = async (req: WebhookRequest, res: WebhookResponse): Promise<void> => {
  try {
    const { id } = req.params;
    const { page = 1, limit = 10 } = req.query;
    const currentUser = req.currentUser;

    if (!id) {
      res.status(400).json({
        error: 'Webhook ID is required',
        code: 'MISSING_WEBHOOK_ID'
      });
      return;
    }

    const result = await webhookService.getWebhookDeliveries(
      id, 
      currentUser.tenant.id, 
      parseInt(page as string), 
      parseInt(limit as string)
    );

    res.status(200).json({
      success: true,
      message: 'Webhook deliveries retrieved successfully',
      data: result.deliveries,
      pagination: result.pagination
    });
  } catch (err: any) {
    console.error('Get webhook deliveries error:', err);
    
    if (err instanceof AppError) {
      res.status(err.statusCode).json({
        error: err.message,
        code: err.code || 'WEBHOOK_DELIVERY_RETRIEVAL_FAILED'
      });
    } else {
      res.status(500).json({
        error: 'Failed to retrieve webhook deliveries',
        code: 'INTERNAL_SERVER_ERROR',
        message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
      });
    }
  }
};

/**
 * Retry a failed webhook delivery
 */
export const retryWebhookDelivery = async (req: WebhookRequest, res: WebhookResponse): Promise<void> => {
  try {
    const { deliveryId } = req.params;
    const currentUser = req.currentUser;

    if (!deliveryId) {
      res.status(400).json({
        error: 'Delivery ID is required',
        code: 'MISSING_DELIVERY_ID'
      });
      return;
    }

    await webhookService.retryDelivery(deliveryId, currentUser.tenant.id);

    res.status(200).json({
      success: true,
      message: 'Webhook delivery retry initiated successfully'
    });
  } catch (err: any) {
    console.error('Retry webhook delivery error:', err);
    
    if (err instanceof AppError) {
      res.status(err.statusCode).json({
        error: err.message,
        code: err.code || 'WEBHOOK_DELIVERY_RETRY_FAILED'
      });
    } else {
      res.status(500).json({
        error: 'Failed to retry webhook delivery',
        code: 'INTERNAL_SERVER_ERROR',
        message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
      });
    }
  }
}; 
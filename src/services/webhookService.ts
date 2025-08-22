import prisma from '../lib/prisma';
import {
  CreateWebhookRequest,
  UpdateWebhookRequest,
  WebhookResponse,
  WebhookDeliveryResponse,
  WebhookEvent,
  IWebhookService
} from '../types';
import { AppError } from '../utils/AppError';
import crypto from 'crypto';

class WebhookService implements IWebhookService {
  /**
   * Create a new webhook for a tenant
   */
  async createWebhook(tenantId: string, data: CreateWebhookRequest): Promise<WebhookResponse> {
    try {
      // Validate URL
      if (!this.isValidUrl(data.url)) {
        throw new AppError('Invalid webhook URL', 400);
      }

      // Validate events
      if (!data.events || data.events.length === 0) {
        throw new AppError('At least one event type is required', 400);
      }

      const webhook = await prisma.webhook.create({
        data: {
          name: data.name,
          url: data.url,
          events: data.events,
          secret: data.secret,
          headers: data.headers,
          retryCount: data.retryCount || 3,
          timeout: data.timeout || 30000,
          tenantId: tenantId
        }
      });

      return this.formatWebhookResponse(webhook);
    } catch (error: any) {
      if (error instanceof AppError) throw error;
      throw new AppError('Failed to create webhook', 500);
    }
  }

  /**
   * Get all webhooks for a tenant
   */
  async getWebhooks(tenantId: string): Promise<WebhookResponse[]> {
    try {
      const webhooks = await prisma.webhook.findMany({
        where: { tenantId },
        orderBy: { createdAt: 'desc' }
      });

      return webhooks.map(webhook => this.formatWebhookResponse(webhook));
    } catch (error: any) {
      throw new AppError('Failed to retrieve webhooks', 500);
    }
  }

  /**
   * Get a specific webhook by ID
   */
  async getWebhookById(webhookId: string, tenantId: string): Promise<WebhookResponse> {
    try {
      const webhook = await prisma.webhook.findFirst({
        where: {
          id: webhookId,
          tenantId: tenantId
        }
      });

      if (!webhook) {
        throw new AppError('Webhook not found', 404);
      }

      return this.formatWebhookResponse(webhook);
    } catch (error: any) {
      if (error instanceof AppError) throw error;
      throw new AppError('Failed to retrieve webhook', 500);
    }
  }

  /**
   * Update a webhook
   */
  async updateWebhook(webhookId: string, tenantId: string, data: UpdateWebhookRequest): Promise<WebhookResponse> {
    try {
      // Check if webhook exists and belongs to tenant
      const existingWebhook = await prisma.webhook.findFirst({
        where: {
          id: webhookId,
          tenantId: tenantId
        }
      });

      if (!existingWebhook) {
        throw new AppError('Webhook not found', 404);
      }

      // Validate URL if provided
      if (data.url && !this.isValidUrl(data.url)) {
        throw new AppError('Invalid webhook URL', 400);
      }

      // Validate events if provided
      if (data.events && data.events.length === 0) {
        throw new AppError('At least one event type is required', 400);
      }

      const webhook = await prisma.webhook.update({
        where: { id: webhookId },
        data: {
          ...(data.name && { name: data.name }),
          ...(data.url && { url: data.url }),
          ...(data.events && { events: data.events }),
          ...(data.secret !== undefined && { secret: data.secret }),
          ...(data.headers && { headers: data.headers }),
          ...(data.isActive !== undefined && { isActive: data.isActive }),
          ...(data.retryCount && { retryCount: data.retryCount }),
          ...(data.timeout && { timeout: data.timeout })
        }
      });

      return this.formatWebhookResponse(webhook);
    } catch (error: any) {
      if (error instanceof AppError) throw error;
      throw new AppError('Failed to update webhook', 500);
    }
  }

  /**
   * Delete a webhook
   */
  async deleteWebhook(webhookId: string, tenantId: string): Promise<void> {
    try {
      // Check if webhook exists and belongs to tenant
      const webhook = await prisma.webhook.findFirst({
        where: {
          id: webhookId,
          tenantId: tenantId
        }
      });

      if (!webhook) {
        throw new AppError('Webhook not found', 404);
      }

      await prisma.webhook.delete({
        where: { id: webhookId }
      });
    } catch (error: any) {
      if (error instanceof AppError) throw error;
      throw new AppError('Failed to delete webhook', 500);
    }
  }

  /**
   * Test a webhook by sending a test payload
   */
  async testWebhook(webhookId: string, tenantId: string): Promise<void> {
    try {
      // Check if webhook exists and belongs to tenant
      const webhook = await prisma.webhook.findFirst({
        where: {
          id: webhookId,
          tenantId: tenantId
        }
      });

      if (!webhook) {
        throw new AppError('Webhook not found', 404);
      }

      if (!webhook.isActive) {
        throw new AppError('Cannot test inactive webhook', 400);
      }

      // Create a test event
      const testEvent: WebhookEvent = {
        type: 'webhook.test',
        data: {
          message: 'This is a test webhook from AddisVerify',
          timestamp: new Date().toISOString(),
          webhook_id: webhookId,
          test: true
        },
        timestamp: new Date()
      };

      // Send the test webhook
      await this.sendWebhook(webhookId, testEvent);
    } catch (error: any) {
      if (error instanceof AppError) throw error;
      throw new AppError('Failed to test webhook', 500);
    }
  }

  /**
   * Get webhook deliveries with pagination
   */
  async getWebhookDeliveries(
    webhookId: string, 
    tenantId: string, 
    page: number = 1, 
    limit: number = 10
  ): Promise<{ deliveries: WebhookDeliveryResponse[]; pagination: any }> {
    try {
      // Verify webhook belongs to tenant
      const webhook = await prisma.webhook.findFirst({
        where: {
          id: webhookId,
          tenantId: tenantId
        }
      });

      if (!webhook) {
        throw new AppError('Webhook not found', 404);
      }

      const skip = (page - 1) * limit;

      const [deliveries, total] = await Promise.all([
        prisma.webhookDelivery.findMany({
          where: { webhookId },
          orderBy: { createdAt: 'desc' },
          skip,
          take: limit
        }),
        prisma.webhookDelivery.count({
          where: { webhookId }
        })
      ]);

      const totalPages = Math.ceil(total / limit);

      return {
        deliveries: deliveries.map(delivery => this.formatDeliveryResponse(delivery)),
        pagination: {
          page,
          limit,
          total,
          totalPages,
          hasNext: page < totalPages,
          hasPrev: page > 1
        }
      };
    } catch (error: any) {
      if (error instanceof AppError) throw error;
      throw new AppError('Failed to retrieve webhook deliveries', 500);
    }
  }

  /**
   * Retry a failed webhook delivery
   */
  async retryDelivery(deliveryId: string, tenantId: string): Promise<void> {
    try {
      const delivery = await prisma.webhookDelivery.findFirst({
        where: { id: deliveryId },
        include: { webhook: true }
      });

      if (!delivery) {
        throw new AppError('Delivery not found', 404);
      }

      if (delivery.webhook.tenantId !== tenantId) {
        throw new AppError('Unauthorized', 403);
      }

      if (delivery.status === 'DELIVERED') {
        throw new AppError('Cannot retry a successful delivery', 400);
      }

      // Reset delivery for retry
      await prisma.webhookDelivery.update({
        where: { id: deliveryId },
        data: {
          status: 'PENDING',
          retryCount: delivery.retryCount + 1,
          nextRetryAt: new Date(),
          error: null
        }
      });

      // Trigger the webhook delivery
      await this.sendWebhook(delivery.webhookId, {
        type: delivery.event,
        data: delivery.payload,
        timestamp: new Date(),
        tenantId: delivery.webhook.tenantId
      });
    } catch (error: any) {
      if (error instanceof AppError) throw error;
      throw new AppError('Failed to retry delivery', 500);
    }
  }

  /**
   * Send a webhook
   */
  async sendWebhook(webhookId: string, event: WebhookEvent): Promise<void> {
    try {
      const webhook = await prisma.webhook.findUnique({
        where: { id: webhookId }
      });

      if (!webhook || !webhook.isActive) {
        return;
      }

      // Check if webhook listens to this event type
      if (!webhook.events.includes(event.type)) {
        return;
      }

      // Create delivery record
      const delivery = await prisma.webhookDelivery.create({
        data: {
          webhookId: webhookId,
          event: event.type,
          payload: event.data,
          status: 'PENDING',
          retryCount: 0,
          scheduledAt: new Date()
        }
      });

      // Send webhook asynchronously
      this.deliverWebhook(delivery.id, webhook, event).catch(error => {
        console.error('Webhook delivery failed:', error);
      });
    } catch (error: any) {
      console.error('Failed to send webhook:', error);
    }
  }

  /**
   * Deliver webhook to the endpoint
   */
  private async deliverWebhook(deliveryId: string, webhook: any, event: WebhookEvent): Promise<void> {
    try {
      const payload = {
        event: event.type,
        data: event.data,
        timestamp: event.timestamp.toISOString(),
        webhook_id: webhook.id
      };

      // Add signature if secret is configured
      let headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'User-Agent': 'AddisVerify-Webhook/1.0'
      };

      if (webhook.secret) {
        const signature = this.generateSignature(payload, webhook.secret);
        headers['X-Webhook-Signature'] = signature;
      }

      // Add custom headers
      if (webhook.headers) {
        headers = { ...headers, ...webhook.headers };
      }

      const response = await fetch(webhook.url, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(webhook.timeout)
      });

      const responseData = await response.text();

      // Update delivery record
      await prisma.webhookDelivery.update({
        where: { id: deliveryId },
        data: {
          status: response.ok ? 'DELIVERED' : 'FAILED',
          statusCode: response.status,
          response: {
            status: response.status,
            statusText: response.statusText,
            headers: Object.fromEntries(response.headers.entries()),
            body: responseData
          },
          deliveredAt: new Date(),
          error: response.ok ? null : `HTTP ${response.status}: ${response.statusText}`
        }
      });

      // Retry logic for failed deliveries
      if (!response.ok && webhook.retryCount > 0) {
        await this.scheduleRetry(deliveryId, webhook);
      }
    } catch (error: any) {
      console.error('Webhook delivery error:', error);

      await prisma.webhookDelivery.update({
        where: { id: deliveryId },
        data: {
          status: 'FAILED',
          error: error.message,
          deliveredAt: new Date()
        }
      });

      // Schedule retry if retries remaining
      const delivery = await prisma.webhookDelivery.findUnique({
        where: { id: deliveryId },
        include: { webhook: true }
      });

      if (delivery && delivery.retryCount < delivery.webhook.retryCount) {
        await this.scheduleRetry(deliveryId, delivery.webhook);
      }
    }
  }

  /**
   * Schedule a retry for failed webhook delivery
   */
  private async scheduleRetry(deliveryId: string, webhook: any): Promise<void> {
    const retryDelay = Math.min(1000 * Math.pow(2, webhook.retryCount), 30000); // Exponential backoff, max 30s
    const nextRetryAt = new Date(Date.now() + retryDelay);

    await prisma.webhookDelivery.update({
      where: { id: deliveryId },
      data: {
        status: 'RETRYING',
        retryCount: { increment: 1 },
        nextRetryAt
      }
    });

    // Schedule retry
    setTimeout(async () => {
      const delivery = await prisma.webhookDelivery.findUnique({
        where: { id: deliveryId },
        include: { webhook: true }
      });

      if (delivery && delivery.status === 'RETRYING') {
        await this.deliverWebhook(deliveryId, delivery.webhook, {
          type: delivery.event,
          data: delivery.payload,
          timestamp: new Date(),
          tenantId: delivery.webhook.tenantId
        });
      }
    }, retryDelay);
  }

  /**
   * Generate webhook signature
   */
  private generateSignature(payload: any, secret: string): string {
    const body = JSON.stringify(payload);
    return crypto
      .createHmac('sha256', secret)
      .update(body)
      .digest('hex');
  }

  /**
   * Validate URL format
   */
  private isValidUrl(url: string): boolean {
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Format webhook response
   */
  private formatWebhookResponse(webhook: any): WebhookResponse {
    return {
      id: webhook.id,
      name: webhook.name,
      url: webhook.url,
      events: webhook.events,
      secret: webhook.secret,
      isActive: webhook.isActive,
      retryCount: webhook.retryCount,
      timeout: webhook.timeout,
      headers: webhook.headers,
      tenantId: webhook.tenantId,
      createdAt: webhook.createdAt,
      updatedAt: webhook.updatedAt
    };
  }

  /**
   * Format delivery response
   */
  private formatDeliveryResponse(delivery: any): WebhookDeliveryResponse {
    return {
      id: delivery.id,
      webhookId: delivery.webhookId,
      event: delivery.event,
      payload: delivery.payload,
      response: delivery.response,
      status: delivery.status,
      statusCode: delivery.statusCode,
      retryCount: delivery.retryCount,
      error: delivery.error,
      scheduledAt: delivery.scheduledAt,
      deliveredAt: delivery.deliveredAt,
      nextRetryAt: delivery.nextRetryAt,
      createdAt: delivery.createdAt,
      updatedAt: delivery.updatedAt
    };
  }
}

export default new WebhookService(); 
import { EventEmitter } from 'events';
import webhookService from './webhookService';
import { WebhookEvent } from '../types';

class WebhookEventService extends EventEmitter {
  constructor() {
    super();
    this.setupEventListeners();
  }

  /**
   * Setup event listeners for webhook events
   */
  private setupEventListeners(): void {
    // User events
    this.on('user.created', this.handleUserCreated.bind(this));
    this.on('user.updated', this.handleUserUpdated.bind(this));
    this.on('user.deleted', this.handleUserDeleted.bind(this));
    this.on('user.deactivated', this.handleUserDeactivated.bind(this));

    // Tenant events
    this.on('tenant.created', this.handleTenantCreated.bind(this));
    this.on('tenant.updated', this.handleTenantUpdated.bind(this));
    this.on('tenant.deleted', this.handleTenantDeleted.bind(this));
    this.on('tenant.status.changed', this.handleTenantStatusChanged.bind(this));

    // API Key events
    this.on('apikey.created', this.handleApiKeyCreated.bind(this));
    this.on('apikey.updated', this.handleApiKeyUpdated.bind(this));
    this.on('apikey.deleted', this.handleApiKeyDeleted.bind(this));
    this.on('apikey.used', this.handleApiKeyUsed.bind(this));

    // Verification events (simplified)
    this.on('verification.session.created', this.handleVerificationSessionCreated.bind(this));
    this.on('verification.session.started', this.handleVerificationSessionStarted.bind(this));
    this.on('verification.session.completed', this.handleVerificationSessionCompleted.bind(this));
    this.on('verification.session.failed', this.handleVerificationSessionFailed.bind(this));
    this.on('verification.session.expired', this.handleVerificationSessionExpired.bind(this));
    this.on('verification.completed', this.handleVerificationCompleted.bind(this));

    // Webhook events
    this.on('webhook.created', this.handleWebhookCreated.bind(this));
    this.on('webhook.updated', this.handleWebhookUpdated.bind(this));
    this.on('webhook.deleted', this.handleWebhookDeleted.bind(this));
    this.on('webhook.delivery.failed', this.handleWebhookDeliveryFailed.bind(this));
    this.on('webhook.delivery.succeeded', this.handleWebhookDeliverySucceeded.bind(this));
  }

  // User event handlers
  private async handleUserCreated(data: any): Promise<void> {
    await this.triggerWebhooks({
      type: 'user.created',
      data: data,
      timestamp: new Date(),
      tenantId: data.tenantId
    });
  }

  private async handleUserUpdated(data: any): Promise<void> {
    await this.triggerWebhooks({
      type: 'user.updated',
      data: data,
      timestamp: new Date(),
      tenantId: data.tenantId
    });
  }

  private async handleUserDeleted(data: any): Promise<void> {
    await this.triggerWebhooks({
      type: 'user.deleted',
      data: data,
      timestamp: new Date(),
      tenantId: data.tenantId
    });
  }

  private async handleUserDeactivated(data: any): Promise<void> {
    await this.triggerWebhooks({
      type: 'user.deactivated',
      data: data,
      timestamp: new Date(),
      tenantId: data.tenantId
    });
  }

  // Tenant event handlers
  private async handleTenantCreated(data: any): Promise<void> {
    await this.triggerWebhooks({
      type: 'tenant.created',
      data: data,
      timestamp: new Date(),
      tenantId: data.tenantId
    });
  }

  private async handleTenantUpdated(data: any): Promise<void> {
    await this.triggerWebhooks({
      type: 'tenant.updated',
      data: data,
      timestamp: new Date(),
      tenantId: data.tenantId
    });
  }

  private async handleTenantDeleted(data: any): Promise<void> {
    await this.triggerWebhooks({
      type: 'tenant.deleted',
      data: data,
      timestamp: new Date(),
      tenantId: data.tenantId
    });
  }

  private async handleTenantStatusChanged(data: any): Promise<void> {
    await this.triggerWebhooks({
      type: 'tenant.status.changed',
      data: data,
      timestamp: new Date(),
      tenantId: data.tenantId
    });
  }

  // API Key event handlers
  private async handleApiKeyCreated(data: any): Promise<void> {
    await this.triggerWebhooks({
      type: 'apikey.created',
      data: data,
      timestamp: new Date(),
      tenantId: data.tenantId
    });
  }

  private async handleApiKeyUpdated(data: any): Promise<void> {
    await this.triggerWebhooks({
      type: 'apikey.updated',
      data: data,
      timestamp: new Date(),
      tenantId: data.tenantId
    });
  }

  private async handleApiKeyDeleted(data: any): Promise<void> {
    await this.triggerWebhooks({
      type: 'apikey.deleted',
      data: data,
      timestamp: new Date(),
      tenantId: data.tenantId
    });
  }

  private async handleApiKeyUsed(data: any): Promise<void> {
    await this.triggerWebhooks({
      type: 'apikey.used',
      data: data,
      timestamp: new Date(),
      tenantId: data.tenantId
    });
  }

  // Verification event handlers (simplified)
  private async handleVerificationSessionCreated(data: any): Promise<void> {
    await this.triggerWebhooks({
      type: 'verification.session.created',
      data: data,
      timestamp: new Date(),
      tenantId: data.tenant_id
    });
  }

  private async handleVerificationSessionStarted(data: any): Promise<void> {
    await this.triggerWebhooks({
      type: 'verification.session.started',
      data: data,
      timestamp: new Date(),
      tenantId: data.tenant_id
    });
  }

  private async handleVerificationSessionCompleted(data: any): Promise<void> {
    await this.triggerWebhooks({
      type: 'verification.session.completed',
      data: data,
      timestamp: new Date(),
      tenantId: data.tenant_id
    });
  }

  private async handleVerificationSessionFailed(data: any): Promise<void> {
    await this.triggerWebhooks({
      type: 'verification.session.failed',
      data: data,
      timestamp: new Date(),
      tenantId: data.tenant_id
    });
  }

  private async handleVerificationSessionExpired(data: any): Promise<void> {
    await this.triggerWebhooks({
      type: 'verification.session.expired',
      data: data,
      timestamp: new Date(),
      tenantId: data.tenant_id
    });
  }

  private async handleVerificationCompleted(data: any): Promise<void> {
    await this.triggerWebhooks({
      type: 'verification.completed',
      data: data,
      timestamp: new Date(),
      tenantId: data.tenant_id
    });
  }

  // Webhook event handlers
  private async handleWebhookCreated(data: any): Promise<void> {
    await this.triggerWebhooks({
      type: 'webhook.created',
      data: data,
      timestamp: new Date(),
      tenantId: data.tenantId
    });
  }

  private async handleWebhookUpdated(data: any): Promise<void> {
    await this.triggerWebhooks({
      type: 'webhook.updated',
      data: data,
      timestamp: new Date(),
      tenantId: data.tenantId
    });
  }

  private async handleWebhookDeleted(data: any): Promise<void> {
    await this.triggerWebhooks({
      type: 'webhook.deleted',
      data: data,
      timestamp: new Date(),
      tenantId: data.tenantId
    });
  }

  private async handleWebhookDeliveryFailed(data: any): Promise<void> {
    await this.triggerWebhooks({
      type: 'webhook.delivery.failed',
      data: data,
      timestamp: new Date(),
      tenantId: data.tenantId
    });
  }

  private async handleWebhookDeliverySucceeded(data: any): Promise<void> {
    await this.triggerWebhooks({
      type: 'webhook.delivery.succeeded',
      data: data,
      timestamp: new Date(),
      tenantId: data.tenantId
    });
  }

  /**
   * Trigger webhooks for a specific event
   */
  private async triggerWebhooks(event: WebhookEvent): Promise<void> {
    try {
      const webhooks = await webhookService.getWebhooks(event.tenantId);
      
      for (const webhook of webhooks) {
        if (webhook.isActive && webhook.events.includes(event.type)) {
          await webhookService.sendWebhook(webhook.id, event);
        }
      }
    } catch (error) {
      console.error('Error triggering webhooks:', error);
    }
  }

  /**
   * Emit a custom event
   */
  emitCustomEvent(eventType: string, data: any, tenantId: string): void {
    this.emit(eventType, { ...data, tenantId });
  }
}

export default new WebhookEventService(); 
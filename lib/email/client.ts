/**
 * Email Client
 * Uses Resend in production, nodemailer fallback for development
 */

import nodemailer from "nodemailer";
import { Resend } from "resend";

import { getConfig, isResendEnabled } from "../config";
import logger from "../logger";

const emailLogger = logger.child({ module: "email" });

// Singleton instances
let resendClient: Resend | null = null;
let nodemailerTransport: nodemailer.Transporter | null = null;

/**
 * Get Resend client (creates singleton)
 */
function getResendClient(): Resend | null {
  if (!isResendEnabled()) {
    return null;
  }

  if (!resendClient) {
    const config = getConfig();
    resendClient = new Resend(config.RESEND_API_KEY);
  }

  return resendClient;
}

/**
 * Get Nodemailer transport for development
 */
function getNodemailerTransport(): nodemailer.Transporter {
  if (!nodemailerTransport) {
    const config = getConfig();

    if (config.SMTP_HOST) {
      // Use configured SMTP
      nodemailerTransport = nodemailer.createTransport({
        host: config.SMTP_HOST,
        port: config.SMTP_PORT || 587,
        secure: config.SMTP_PORT === 465,
        auth:
          config.SMTP_USER && config.SMTP_PASS
            ? {
                user: config.SMTP_USER,
                pass: config.SMTP_PASS,
              }
            : undefined,
      });
    } else {
      // Use ethereal for testing (logs to console)
      nodemailerTransport = nodemailer.createTransport({
        host: "localhost",
        port: 1025, // MailHog default port
        ignoreTLS: true,
      });
    }
  }

  return nodemailerTransport;
}

export interface EmailOptions {
  to: string | string[];
  subject: string;
  text?: string;
  html?: string;
  from?: string;
  replyTo?: string;
  tags?: { name: string; value: string }[];
}

export interface EmailResult {
  success: boolean;
  messageId?: string;
  error?: string;
}

/**
 * Send an email
 * Uses Resend in production, falls back to nodemailer
 */
export async function sendEmail(options: EmailOptions): Promise<EmailResult> {
  const config = getConfig();
  const defaultFrom =
    config.RESEND_FROM_EMAIL ||
    config.SMTP_FROM ||
    "noreply@e-invoicing-copilot.local";

  const emailData = {
    from: options.from || defaultFrom,
    to: Array.isArray(options.to) ? options.to : [options.to],
    subject: options.subject,
    text: options.text,
    html: options.html,
    replyTo: options.replyTo,
  };

  // Try Resend first
  const resend = getResendClient();
  if (resend) {
    try {
      const result = await resend.emails.send({
        ...emailData,
        tags: options.tags,
      });

      if (result.error) {
        emailLogger.error(
          { error: result.error, to: emailData.to },
          "Resend email failed"
        );
        return { success: false, error: result.error.message };
      }

      emailLogger.info(
        { messageId: result.data?.id, to: emailData.to },
        "Email sent via Resend"
      );

      return { success: true, messageId: result.data?.id };
    } catch (error) {
      emailLogger.error({ error, to: emailData.to }, "Resend email error");
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  // Fallback to nodemailer
  try {
    const transport = getNodemailerTransport();
    const result = await transport.sendMail(emailData);

    emailLogger.info(
      { messageId: result.messageId, to: emailData.to },
      "Email sent via Nodemailer"
    );

    // In dev mode, log the preview URL if using ethereal
    if (process.env.NODE_ENV === "development" && result.accepted) {
      emailLogger.debug(
        { preview: nodemailer.getTestMessageUrl(result) },
        "Email preview available"
      );
    }

    return { success: true, messageId: result.messageId };
  } catch (error) {
    emailLogger.error({ error, to: emailData.to }, "Nodemailer email error");

    // In development, don't fail if email can't be sent
    if (process.env.NODE_ENV === "development") {
      emailLogger.warn(
        { to: emailData.to, subject: options.subject },
        "Email skipped in development (SMTP not available)"
      );
      return { success: true, messageId: "dev-stub" };
    }

    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

/**
 * Email templates
 */

interface InviteEmailParams {
  recipientEmail: string;
  recipientName?: string;
  inviterName: string;
  organizationName: string;
  role: string;
  inviteUrl: string;
  locale: "fr" | "en";
}

export async function sendInviteEmail(
  params: InviteEmailParams
): Promise<EmailResult> {
  const config = getConfig();
  const baseUrl = config.APP_BASE_URL;

  const subjects = {
    fr: `Invitation à rejoindre ${params.organizationName}`,
    en: `Invitation to join ${params.organizationName}`,
  };

  const html =
    params.locale === "fr"
      ? `
    <!DOCTYPE html>
    <html>
    <head><meta charset="utf-8"></head>
    <body style="font-family: sans-serif; line-height: 1.6; color: #333;">
      <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
        <h2>Invitation à rejoindre ${params.organizationName}</h2>
        <p>Bonjour${params.recipientName ? ` ${params.recipientName}` : ""},</p>
        <p>${params.inviterName} vous invite à rejoindre <strong>${params.organizationName}</strong> sur E-Invoicing Migration Copilot en tant que <strong>${params.role}</strong>.</p>
        <p>
          <a href="${params.inviteUrl}" style="display: inline-block; background: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px;">
            Accepter l'invitation
          </a>
        </p>
        <p style="color: #666; font-size: 14px;">Ce lien expire dans 7 jours.</p>
        <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
        <p style="color: #999; font-size: 12px;">
          Si vous n'attendiez pas cette invitation, vous pouvez ignorer cet email.
        </p>
      </div>
    </body>
    </html>
  `
      : `
    <!DOCTYPE html>
    <html>
    <head><meta charset="utf-8"></head>
    <body style="font-family: sans-serif; line-height: 1.6; color: #333;">
      <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
        <h2>Invitation to join ${params.organizationName}</h2>
        <p>Hello${params.recipientName ? ` ${params.recipientName}` : ""},</p>
        <p>${params.inviterName} has invited you to join <strong>${params.organizationName}</strong> on E-Invoicing Migration Copilot as a <strong>${params.role}</strong>.</p>
        <p>
          <a href="${params.inviteUrl}" style="display: inline-block; background: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px;">
            Accept invitation
          </a>
        </p>
        <p style="color: #666; font-size: 14px;">This link expires in 7 days.</p>
        <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
        <p style="color: #999; font-size: 12px;">
          If you weren't expecting this invitation, you can ignore this email.
        </p>
      </div>
    </body>
    </html>
  `;

  return sendEmail({
    to: params.recipientEmail,
    subject: subjects[params.locale],
    html,
    tags: [
      { name: "type", value: "invite" },
      { name: "org", value: params.organizationName },
    ],
  });
}

interface ClientPortalInviteParams {
  recipientEmail: string;
  recipientName?: string;
  organizationName: string;
  dossierName: string;
  inviteUrl: string;
  locale: "fr" | "en";
}

export async function sendClientPortalInvite(
  params: ClientPortalInviteParams
): Promise<EmailResult> {
  const subjects = {
    fr: `Accès à votre espace client - ${params.dossierName}`,
    en: `Access to your client portal - ${params.dossierName}`,
  };

  const html =
    params.locale === "fr"
      ? `
    <!DOCTYPE html>
    <html>
    <head><meta charset="utf-8"></head>
    <body style="font-family: sans-serif; line-height: 1.6; color: #333;">
      <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
        <h2>Accès à votre espace client</h2>
        <p>Bonjour${params.recipientName ? ` ${params.recipientName}` : ""},</p>
        <p>${params.organizationName} vous donne accès à votre espace client pour le dossier <strong>${params.dossierName}</strong>.</p>
        <p>Vous pourrez y consulter l'avancement de votre migration vers la facturation électronique et téléverser les documents requis.</p>
        <p>
          <a href="${params.inviteUrl}" style="display: inline-block; background: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px;">
            Accéder à mon espace
          </a>
        </p>
        <p style="color: #666; font-size: 14px;">Ce lien expire dans 7 jours.</p>
        <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
        <p style="color: #999; font-size: 12px;">
          Si vous n'attendiez pas cet email, veuillez contacter ${params.organizationName}.
        </p>
      </div>
    </body>
    </html>
  `
      : `
    <!DOCTYPE html>
    <html>
    <head><meta charset="utf-8"></head>
    <body style="font-family: sans-serif; line-height: 1.6; color: #333;">
      <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
        <h2>Access to your client portal</h2>
        <p>Hello${params.recipientName ? ` ${params.recipientName}` : ""},</p>
        <p>${params.organizationName} is giving you access to your client portal for the <strong>${params.dossierName}</strong> dossier.</p>
        <p>You can view the progress of your e-invoicing migration and upload required documents.</p>
        <p>
          <a href="${params.inviteUrl}" style="display: inline-block; background: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px;">
            Access my portal
          </a>
        </p>
        <p style="color: #666; font-size: 14px;">This link expires in 7 days.</p>
        <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
        <p style="color: #999; font-size: 12px;">
          If you weren't expecting this email, please contact ${params.organizationName}.
        </p>
      </div>
    </body>
    </html>
  `;

  return sendEmail({
    to: params.recipientEmail,
    subject: subjects[params.locale],
    html,
    tags: [
      { name: "type", value: "client_portal_invite" },
      { name: "dossier", value: params.dossierName },
    ],
  });
}

interface ReminderEmailParams {
  recipientEmail: string;
  recipientName?: string;
  subject: string;
  content: string;
  ctaText?: string;
  ctaUrl?: string;
  locale: "fr" | "en";
}

export async function sendReminderEmail(
  params: ReminderEmailParams
): Promise<EmailResult> {
  const html = `
    <!DOCTYPE html>
    <html>
    <head><meta charset="utf-8"></head>
    <body style="font-family: sans-serif; line-height: 1.6; color: #333;">
      <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
        <p>Bonjour${params.recipientName ? ` ${params.recipientName}` : ""},</p>
        ${params.content}
        ${
          params.ctaUrl && params.ctaText
            ? `
        <p>
          <a href="${params.ctaUrl}" style="display: inline-block; background: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px;">
            ${params.ctaText}
          </a>
        </p>
        `
            : ""
        }
        <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
        <p style="color: #999; font-size: 12px;">
          ${
            params.locale === "fr"
              ? "Cet email est envoyé automatiquement par E-Invoicing Migration Copilot."
              : "This email is sent automatically by E-Invoicing Migration Copilot."
          }
        </p>
      </div>
    </body>
    </html>
  `;

  return sendEmail({
    to: params.recipientEmail,
    subject: params.subject,
    html,
    tags: [{ name: "type", value: "reminder" }],
  });
}

/**
 * Check if email service is available
 */
export function isEmailEnabled(): boolean {
  return isResendEnabled() || !!getConfig().SMTP_HOST;
}

/**
 * Send portal invite email (simple wrapper for compatibility)
 */
interface PortalInviteEmailOptions {
  to: string;
  name: string;
  inviteToken: string;
  organisationName: string;
}

export async function sendPortalInviteEmail(
  options: PortalInviteEmailOptions
): Promise<EmailResult> {
  const config = getConfig();
  const inviteUrl = `${config.APP_BASE_URL}/portal/invite?token=${options.inviteToken}`;

  return sendClientPortalInvite({
    recipientEmail: options.to,
    recipientName: options.name,
    organizationName: options.organisationName,
    dossierName: "Client Portal",
    inviteUrl,
    locale: "fr",
  });
}

import "server-only";
import { after } from "next/server";
import type { AuthDependencies } from "./auth-options";
import { getPrisma } from "./db/prisma";
import { getEmailService } from "./services/email";
import { EmailDeliveryError, type EmailMessage } from "./services/email/email-service";
import { changeEmailMessage, resetPasswordMessage, verifyEmailMessage } from "./services/email/templates";

async function deliver(message: () => EmailMessage) {
  try {
    await getEmailService().send(message());
  } catch (error) {
    // Never surface delivery or template failures to the caller: responses must not reveal account state.
    const reason = error instanceof EmailDeliveryError ? error.reason : "error";
    console.error(JSON.stringify({ event: "auth.email_failed", reason }));
  }
}

function runInBackground(task: Promise<unknown>) {
  const safe = task.catch(() => {});
  try {
    after(() => safe);
  } catch {
    void safe;
  }
}

export const authDependencies: AuthDependencies = {
  runInBackground,
  isUserDisabled: async (userId) => Boolean(await getPrisma().user.findFirst({ where: { id: userId, disabledAt: { not: null } }, select: { id: true } })),
  sendVerificationEmail: ({ user, url }) => deliver(() => verifyEmailMessage({ to: user.email, name: user.name, url })),
  sendChangeEmailConfirmation: ({ user, newEmail, url }) => deliver(() => changeEmailMessage({ to: user.email, name: user.name, newEmail, url })),
  sendResetPassword: ({ user, url }) => deliver(() => resetPasswordMessage({ to: user.email, name: user.name, url })),
};

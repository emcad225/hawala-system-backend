import nodemailer from "nodemailer";
import { env } from "../config/env";

// =========================
// SMTP CONFIGURATION
// =========================
//
// نستخدم MAIL_USER / MAIL_PASS من environment.
// لا نطبع بيانات SMTP أو reset token في logs.
//

const mailUser =
  process.env.MAIL_USER?.trim();

const mailPass =
  process.env.MAIL_PASS?.trim();

const mailFrom =
  process.env.MAIL_FROM?.trim();

if (!mailUser) {
  throw new Error(
    "MAIL_USER is required"
  );
}

if (!mailPass) {
  throw new Error(
    "MAIL_PASS is required"
  );
}

if (!mailFrom) {
  throw new Error(
    "MAIL_FROM is required"
  );
}

const transporter =
  nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: mailUser,
      pass: mailPass,
    },
  });

// =========================
// OPTIONAL SMTP CHECK
// =========================

export async function verifyMailer() {
  await transporter.verify();
}

// =========================
// PASSWORD RESET EMAIL
// =========================

export async function sendPasswordResetEmail(
  email: string,
  resetLink: string
) {
  if (
    typeof email !== "string" ||
    !email.trim()
  ) {
    throw new Error(
      "البريد الإلكتروني مطلوب"
    );
  }

  const link =
    typeof resetLink === "string"
      ? resetLink.trim()
      : "";

  if (!link) {
    throw new Error(
      "رابط إعادة تعيين كلمة المرور مطلوب"
    );
  }

  // نتحقق أن الرابط يعود إلى واجهة
  // التطبيق المعرّفة في environment.
  const expectedOrigin =
    new URL(
      env.FRONTEND_URL
    ).origin;

  const parsedLink =
    new URL(link);

  if (
    parsedLink.origin !==
    expectedOrigin
  ) {
    throw new Error(
      "رابط إعادة التعيين غير صالح"
    );
  }

  await transporter.sendMail({
    from: `"نظام الحوالات" <${mailFrom}>`,
    to: email.trim(),
    subject:
      "إعادة تعيين كلمة المرور - نظام الحوالات",

    html: `
      <!DOCTYPE html>
      <html dir="rtl">
        <head>
          <meta charset="UTF-8" />
          <meta
            name="viewport"
            content="width=device-width, initial-scale=1.0"
          />
        </head>

        <body
          style="
            margin:0;
            padding:0;
            background:#f1f5f9;
            font-family:Arial,Helvetica,sans-serif;
          "
        >
          <div
            style="
              max-width:600px;
              margin:40px auto;
              padding:20px;
            "
          >
            <div
              style="
                background:#ffffff;
                border-radius:18px;
                padding:35px 25px;
                text-align:center;
              "
            >
              <div
                style="
                  width:64px;
                  height:64px;
                  line-height:64px;
                  margin:0 auto 20px;
                  background:#0f172a;
                  color:#ffffff;
                  border-radius:16px;
                  font-size:28px;
                  font-weight:bold;
                "
              >
                ح
              </div>

              <h2
                style="
                  margin:0 0 12px;
                  color:#0f172a;
                  font-size:24px;
                "
              >
                إعادة تعيين كلمة المرور
              </h2>

              <p
                style="
                  margin:0 0 10px;
                  color:#475569;
                  font-size:16px;
                  line-height:1.8;
                "
              >
                وصلنا طلب لإعادة تعيين كلمة المرور الخاصة بحسابك.
              </p>

              <p
                style="
                  margin:0 0 25px;
                  color:#64748b;
                  font-size:14px;
                "
              >
                اضغط على الزر التالي لاختيار كلمة مرور جديدة:
              </p>

              <table
                role="presentation"
                border="0"
                cellpadding="0"
                cellspacing="0"
                style="margin:0 auto 25px;"
              >
                <tr>
                  <td
                    align="center"
                    bgcolor="#0f172a"
                    style="border-radius:10px;"
                  >
                    <a
                      href="${link}"
                      target="_blank"
                      rel="noopener noreferrer"
                      style="
                        display:inline-block;
                        padding:15px 30px;
                        background:#0f172a;
                        color:#ffffff;
                        font-size:16px;
                        font-weight:bold;
                        text-decoration:none;
                        border-radius:10px;
                      "
                    >
                      إعادة تعيين كلمة المرور
                    </a>
                  </td>
                </tr>
              </table>

              <p
                style="
                  margin:20px 0 8px;
                  color:#94a3b8;
                  font-size:12px;
                "
              >
                إذا لم يعمل الزر، يمكنك الضغط على الرابط التالي:
              </p>

              <a
                href="${link}"
                target="_blank"
                rel="noopener noreferrer"
                style="
                  display:block;
                  color:#2563eb;
                  font-size:13px;
                  line-height:1.6;
                  word-break:break-all;
                  text-decoration:underline;
                "
              >
                ${link}
              </a>

              <div
                style="
                  margin-top:25px;
                  padding-top:20px;
                  border-top:1px solid #e2e8f0;
                "
              >
                <p
                  style="
                    margin:0 0 8px;
                    color:#64748b;
                    font-size:13px;
                  "
                >
                  ⏱ هذا الرابط صالح لمدة ساعة واحدة فقط.
                </p>

                <p
                  style="
                    margin:0;
                    color:#94a3b8;
                    font-size:12px;
                  "
                >
                  إذا لم تطلب إعادة تعيين كلمة المرور، يمكنك تجاهل هذه الرسالة.
                </p>
              </div>
            </div>

            <p
              style="
                text-align:center;
                margin-top:20px;
                color:#94a3b8;
                font-size:11px;
              "
            >
              نظام إدارة الحوالات © 2026
            </p>
          </div>
        </body>
      </html>
    `,

    text: `
إعادة تعيين كلمة المرور

وصلنا طلب لإعادة تعيين كلمة المرور الخاصة بحسابك.

اضغط على الرابط التالي:

${link}

هذا الرابط صالح لمدة ساعة واحدة فقط.

إذا لم تطلب إعادة تعيين كلمة المرور، يمكنك تجاهل هذه الرسالة.
    `.trim(),
  });
}

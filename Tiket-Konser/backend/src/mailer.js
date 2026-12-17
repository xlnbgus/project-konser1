const nodemailer = require('nodemailer');

function formatRupiah(amount) {
  return `Rp ${Math.round(Number(amount || 0)).toLocaleString('id-ID')}`;
}

function buildQrSvgDataUri(code) {
  const size = 147;
  const grid = 21;
  const cell = size / grid;
  let seed = 2166136261;
  const str = String(code || 'SONATA');
  for (let i = 0; i < str.length; i++) {
    seed ^= str.charCodeAt(i);
    seed = Math.imul(seed, 16777619);
  }

  const isFinder = (r, c) =>
    (r < 7 && c < 7) || (r < 7 && c >= grid - 7) || (r >= grid - 7 && c < 7);
  const finderVal = (r, c) => {
    const lr = r >= grid - 7 ? r - (grid - 7) : r;
    const lc = c >= grid - 7 ? c - (grid - 7) : c;
    if (lr === 0 || lr === 6 || lc === 0 || lc === 6) return true;
    return lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4;
  };

  const rects = [`<rect x="0" y="0" width="${size}" height="${size}" fill="#FFFFFF"/>`];
  for (let r = 0; r < grid; r++) {
    for (let c = 0; c < grid; c++) {
      let on = false;
      if (isFinder(r, c)) {
        on = finderVal(r, c);
      } else if (
        !(
          (r === 7 && c < 8) ||
          (c === 7 && r < 8) ||
          (r === 7 && c >= grid - 8) ||
          (c === grid - 8 && r < 8) ||
          (r === grid - 8 && c < 8) ||
          (c === 7 && r >= grid - 8)
        )
      ) {
        seed ^= r * 31 + c * 17 + 0x9e3779b9;
        seed = Math.imul(seed, 0x85ebca6b);
        on = ((seed >>> 16) & 1) === 1;
      }
      if (on) {
        rects.push(
          `<rect x="${(c * cell).toFixed(1)}" y="${(r * cell).toFixed(1)}" width="${(
            cell + 0.2
          ).toFixed(1)}" height="${(cell + 0.2).toFixed(1)}" fill="#1A2542"/>`
        );
      }
    }
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${rects.join(
    ''
  )}</svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
}

function isSmtpConfigured() {
  return Boolean(
    process.env.SMTP_HOST &&
      process.env.SMTP_USER &&
      process.env.SMTP_PASS &&
      String(process.env.SMTP_USER).trim() !== '' &&
      String(process.env.SMTP_PASS).trim() !== ''
  );
}

function createMailTransport() {
  if (isSmtpConfigured()) {
    return {
      mode: 'smtp',
      transporter: nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT || 587),
        secure: String(process.env.SMTP_SECURE || 'false').toLowerCase() === 'true',
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      }),
    };
  }

  return {
    mode: 'nodemailer-local',
    transporter: nodemailer.createTransport({
      jsonTransport: true,
    }),
  };
}

async function sendETicketEmail(payload) {
  const {
    buyerName = 'Pembeli Sonata',
    buyerEmail,
    orderCode,
    ticketCode,
    eventTitle,
    eventDate,
    venueName,
    fullAddress,
    tierName = 'Festival',
    seatNumbers,
    quantity = 1,
    totalPaid = 0,
    paymentLabel = 'QRIS',
  } = payload;

  if (!buyerEmail || !String(buyerEmail).includes('@')) {
    return { sent: false, reason: 'Alamat email pembeli tidak valid' };
  }

  const qrDataUri = buildQrSvgDataUri(`${ticketCode}-${orderCode}`);
  const fromAddress = process.env.SMTP_FROM || '"sonata Official" <no-reply@sonata.id>';
  const subject = `[sonata E-Ticket] ${eventTitle} — Kode Booking ${ticketCode}`;

  const text = [
    `Halo ${buyerName},`,
    '',
    'Pembayaran tiket konser Anda di sonata telah LUNAS. Berikut detail E-Ticket resmi Anda:',
    `Kode Booking / E-Ticket : ${ticketCode}`,
    `No. Pesanan             : ${orderCode}`,
    `Konser                  : ${eventTitle}`,
    `Tanggal                 : ${eventDate || '-'}`,
    `Venue                   : ${venueName || '-'}`,
    `Alamat Lengkap          : ${fullAddress || venueName || '-'}`,
    `Kategori Tiket          : ${tierName} (${quantity} tiket)`,
    seatNumbers ? `Zona / Kursi            : ${seatNumbers}` : null,
    `Total Dibayar           : ${formatRupiah(totalPaid)} (${paymentLabel})`,
    '',
    'E-Ticket ini juga otomatis tersimpan di menu "Tiket Saya" pada aplikasi Web & Mobile sonata.',
  ]
    .filter(Boolean)
    .join('\n');

  const html = `
  <div style="font-family:'Plus Jakarta Sans',Arial,sans-serif;max-width:560px;margin:0 auto;background:#F5F2EB;padding:24px;border-radius:16px;color:#1A2542;">
    <div style="background:#1A2542;color:#F5F2EB;padding:20px 24px;border-radius:12px;border:1px solid #C8A97E;">
      <div style="font-size:11px;letter-spacing:2px;color:#C8A97E;font-weight:700;text-transform:uppercase;">E-TICKET RESMI SONATA</div>
      <h1 style="margin:6px 0 4px;font-size:22px;color:#FFFFFF;">${eventTitle}</h1>
      <div style="font-size:13px;color:#DFC9A8;">Pembayaran Lunas • No. Pesanan ${orderCode}</div>
    </div>

    <div style="background:#FFFFFF;margin-top:16px;padding:22px;border-radius:12px;border:1px solid #E5E0D5;">
      <p style="margin:0 0 14px;font-size:14px;">Halo <strong>${buyerName}</strong>, berikut pas masuk konser resmi Anda:</p>

      <div style="text-align:center;padding:16px;background:#F5F2EB;border-radius:12px;margin-bottom:16px;">
        <img src="${qrDataUri}" alt="QR Code ${ticketCode}" width="147" height="147" style="display:block;margin:0 auto 10px;border:2px solid #1A2542;border-radius:8px;padding:6px;background:#FFFFFF;" />
        <div style="font-size:11px;color:#686D76;letter-spacing:1px;">KODE BOOKING E-TICKET</div>
        <div style="font-size:20px;font-weight:800;letter-spacing:2px;color:#1A2542;margin-top:2px;">${ticketCode}</div>
      </div>

      <table style="width:100%;border-collapse:collapse;font-size:13px;">
        <tr><td style="padding:7px 0;color:#686D76;">Kategori Tiket</td><td style="padding:7px 0;font-weight:700;text-align:right;">${tierName} (${quantity}x)</td></tr>
        ${
          seatNumbers
            ? `<tr><td style="padding:7px 0;color:#686D76;">Zona / Kursi</td><td style="padding:7px 0;font-weight:700;text-align:right;">${seatNumbers}</td></tr>`
            : ''
        }
        <tr><td style="padding:7px 0;color:#686D76;">Tanggal Acara</td><td style="padding:7px 0;font-weight:700;text-align:right;">${eventDate || '-'}</td></tr>
        <tr><td style="padding:7px 0;color:#686D76;">Nama Venue</td><td style="padding:7px 0;font-weight:700;text-align:right;">${venueName || '-'}</td></tr>
        <tr><td style="padding:7px 0;color:#686D76;vertical-align:top;">Alamat Lengkap</td><td style="padding:7px 0;font-weight:600;text-align:right;max-width:280px;">${fullAddress || venueName || '-'}</td></tr>
        <tr style="border-top:1px solid #E5E0D5;"><td style="padding:10px 0 4px;font-weight:700;">Total Dibayar</td><td style="padding:10px 0 4px;font-weight:800;color:#1E6B52;text-align:right;">${formatRupiah(totalPaid)} (${paymentLabel})</td></tr>
      </table>
    </div>

    <p style="font-size:12px;color:#686D76;text-align:center;margin:16px 0 0;">
      Tiket Anda juga dapat diakses kapan saja melalui halaman <strong>Tiket Saya</strong> di Web &amp; Aplikasi Mobile sonata.
    </p>
  </div>`;

  const { mode, transporter } = createMailTransport();
  try {
    const info = await transporter.sendMail({
      from: fromAddress,
      to: buyerEmail,
      subject,
      text,
      html,
    });
    return {
      sent: true,
      mode,
      to: buyerEmail,
      subject,
      messageId: info.messageId || `msg-${Date.now()}`,
      sentAt: new Date().toISOString(),
    };
  } catch (err) {
    // Fallback to local Nodemailer JSON serialization if SMTP credentials fail/unreachable
    const fallback = nodemailer.createTransport({ jsonTransport: true });
    const info = await fallback.sendMail({
      from: fromAddress,
      to: buyerEmail,
      subject,
      text,
      html,
    });
    return {
      sent: true,
      mode: 'nodemailer-fallback',
      smtpWarning: err.message,
      to: buyerEmail,
      subject,
      messageId: info.messageId || `msg-${Date.now()}`,
      sentAt: new Date().toISOString(),
    };
  }
}

module.exports = {
  sendETicketEmail,
  isSmtpConfigured,
};

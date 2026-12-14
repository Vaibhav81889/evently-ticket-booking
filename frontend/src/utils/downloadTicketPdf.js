import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';

export async function downloadTicketPdf({ booking, event, user }) {
  const targetEvent = event || booking.event || {};
  const eventTitle = targetEvent.name || targetEvent.title || booking.event_title || 'Evently Event';
  const ticketCount = booking.tickets ?? booking.num_tickets ?? 1;
  const formattedDate = targetEvent.date_time
    ? new Date(targetEvent.date_time).toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      })
    : '';

  const qrPayload = JSON.stringify({
    app: 'Evently',
    bookingId: booking.id,
    eventCode: targetEvent.event_code || '',
    event: eventTitle,
    tickets: ticketCount,
    holder: user?.email || 'Guest',
  });

  const qrDataUrl = await QRCode.toDataURL(qrPayload, {
    width: 320,
    margin: 1,
    color: {
      dark: '#0B0914',
      light: '#FFFFFF',
    },
  });

  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: [210, 95],
  });

  // Ticket background
  doc.setFillColor(255, 255, 255);
  doc.rect(0, 0, 210, 95, 'F');

  // Top dark header banner
  doc.setFillColor(17, 18, 21); // #111215
  doc.rect(0, 0, 210, 22, 'F');

  // Left warm amber accent bar
  doc.setFillColor(245, 158, 11); // #F59E0B
  doc.rect(0, 0, 4, 95, 'F');

  // Brand title & status badge
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text('EVENTLY', 12, 14);

  doc.setFillColor(245, 158, 11);
  doc.roundedRect(92, 6, 46, 9, 2, 2, 'F');
  doc.setTextColor(14, 15, 18);
  doc.setFontSize(8);
  doc.text('CONFIRMED E-TICKET', 115, 12, { align: 'center' });

  // Main ticket stub (left)
  doc.setTextColor(217, 119, 6);
  doc.setFontSize(8);
  doc.text(String(targetEvent.category || 'EVENT').toUpperCase(), 12, 31);

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(16);
  doc.text(doc.splitTextToSize(eventTitle, 128).slice(0, 2), 12, 39);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(71, 85, 105);
  if (formattedDate) {
    doc.text(`Date & Time: ${formattedDate}`, 12, 52);
  }
  doc.text(`Venue: ${targetEvent.venue || 'Venue TBA'}`, 12, 58);

  // Attendee & payment summary row
  doc.setDrawColor(226, 232, 240);
  doc.line(12, 65, 140, 65);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text('ATTENDEE', 12, 72);
  doc.text('ADMIT', 76, 72);
  doc.text('TOTAL PAID', 108, 72);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text(user?.name || user?.email || 'Guest', 12, 79);
  doc.text(`${ticketCount} Ticket(s)`, 76, 79);
  doc.text(`INR ${Number(booking.total_price).toFixed(2)}`, 108, 79);

  if (user?.email) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(user.email, 12, 86);
  }

  // Dashed vertical tear-off divider
  doc.setDrawColor(148, 163, 184);
  doc.setLineDashPattern([2, 2], 0);
  doc.line(148, 22, 148, 95);
  doc.setLineDashPattern([], 0);

  // Right QR stub
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text(`#EVT-${booking.id}`, 179, 13, { align: 'center' });

  doc.addImage(qrDataUrl, 'PNG', 157, 27, 44, 44);

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(8.5);
  doc.text('SCAN AT ENTRY', 179, 79, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text(targetEvent.event_code || `EVT-${booking.id}`, 179, 85, {
    align: 'center',
  });

  doc.save(`Evently-Ticket-${booking.id}.pdf`);
}

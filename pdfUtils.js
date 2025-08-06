// utils/pdfUtils.js
const path = require('path');
const PDFDocument = require('pdfkit');

function drawCampo(doc, label, value, x, y, w) {
  doc.font('Helvetica').fontSize(9).text(label, x, y);
  doc.rect(x + 60, y - 2, w, 18).stroke();
  doc.font('Helvetica').fontSize(10).text(value || '', x + 65, y + 3, { width: w - 10 });
}

function generarPDFSalida(res, datos) {
  const doc = new PDFDocument({ margin: 50 });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', 'inline; filename=salida_atencion.pdf');
  doc.pipe(res);

  // Logo y título
  const logoPath = path.join(__dirname, './assets/logo.png');
  doc.image(logoPath, 50, 40, { width: 100 });
  doc.fontSize(10).text(`Fecha: ${new Date(datos.fecha).toLocaleDateString()}`, 400, 50, { align: 'right' });
  doc.font('Helvetica-Bold').fontSize(16).text('SALIDA DE ATENCIÓN', 0, 100, { align: 'center' });

  // DATOS DEL CLIENTE
  let y = 140;
  doc.font('Helvetica-Bold').fontSize(11).text('DATOS DEL CLIENTE', 0, y, { align: 'center' });
  y += 25;
  drawCampo(doc, 'Cliente', datos.cliente, 50, y, 200);
  drawCampo(doc, 'Num. Control', datos.num_control, 300, y, 130);
  y += 25;
  drawCampo(doc, 'Dirección', datos.direccion, 50, y, 380);
  y += 25;
  drawCampo(doc, 'Correo', datos.correo, 50, y, 250);
  drawCampo(doc, 'Teléfono', datos.telefono, 330, y, 130);

  // DATOS DEL EQUIPO
  y += 40;
  doc.font('Helvetica-Bold').fontSize(11).text('DATOS DEL EQUIPO', 0, y, { align: 'center' });
  y += 25;
  drawCampo(doc, 'Recibió', datos.recibio || 'TÉCNICO', 50, y, 200);
  drawCampo(doc, 'Fecha Salida', datos.fecha_hora || '', 300, y, 180);
  y += 25;
  drawCampo(doc, 'Equipo', datos.equipo, 50, y, 200);
  drawCampo(doc, 'Marca', datos.marca, 300, y, 180);
  y += 25;
  drawCampo(doc, 'Modelo', datos.modelo, 50, y, 200);
  drawCampo(doc, 'Num. Serie', datos.serie, 300, y, 180);
  y += 25;
  drawCampo(doc, 'Accesorios', datos.accesorios, 50, y, 430);
  y += 25;
  drawCampo(doc, 'Observaciones', datos.observaciones, 50, y, 430);

  // CONDICIONES
  y += 40;
  doc.font('Helvetica-Bold').fontSize(11).text('CONDICIONES DE ENTREGA', 0, y, { align: 'center' });
  y += 20;
  doc.font('Helvetica').fontSize(9).text(
    '- El cliente fue informado del estado del equipo tras la atención.\n' +
    '- Se realizó revisión de funcionamiento y se entrega a conformidad.',
    50, y, { width: 500, lineGap: 2 }
  );

  // Firma
  y += 50;
  doc.font('Helvetica').fontSize(10).text('_____________________________', 0, y, { align: 'center' });
  doc.font('Helvetica').fontSize(8).text('Firma de conformidad del Cliente', 0, y + 12, { align: 'center' });
  doc.font('Helvetica-Bold').fontSize(9).text(datos.cliente, 0, y + 24, { align: 'center' });

  doc.end();
}

module.exports = { generarPDFSalida };

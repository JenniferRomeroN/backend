const express = require('express');
const cors = require('cors');
const axios = require('axios');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const PDFDocument = require('pdfkit');
const path = require('path');

require('dotenv').config();

// ⬇️ FALTABA ESTO
const { createClient } = require('@supabase/supabase-js');
const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY);

const app = express();
app.use(cors());
 app.use(express.json());



// // Ruta de prueba
// app.get('/', (req, res) => {
//   res.send('Servidor funcionando correctamente ✅');
// });

app.get('/api/clientes', async (req, res) => {
  try {
    const { data } = await axios.get(`${process.env.SUPABASE_URL}/rest/v1/clientes`, {
      headers: {
        apikey: process.env.SUPABASE_KEY,
        Authorization: `Bearer ${process.env.SUPABASE_KEY}`
      }
    });

    res.status(200).json(data);
  } catch (error) {
    console.error('❌ ERROR al obtener clientes', error.response?.data || error.message);
    res.status(500).json({ message: 'Error al obtener clientes' });
  }
});


// 👉 Guardar nuevo cliente
app.post('/api/clientes', async (req, res) => {
  const { nombreCompleto, direccion, telefono, correo, contacto, etapa } = req.body;

   console.log('📥 Datos recibidos para nuevo cliente', req.body); // 👈 Agrega esto
  try {
    const response = await axios.post(
      `${process.env.SUPABASE_URL}/rest/v1/clientes`,
      {
        nombreCompleto,
        direccion,
        telefono,
        correo,
        contacto,
        etapa: etapa || 'Pendiente'
      },
      {
        headers: {
          apikey: process.env.SUPABASE_KEY,
          Authorization: `Bearer ${process.env.SUPABASE_KEY}`,
          'Content-Type': 'application/json',
          Prefer: 'return=representation',
        },
      }
    );

    const nuevoCliente = response.data[0];
    res.status(200).json({ message: 'Cliente guardado', id: nuevoCliente.id });
  } catch (error) {
    console.error("❌ ERROR en /api/clientes:", error.response?.data || error.message);
    res.status(500).json({ message: 'Error al guardar cliente' });
  }
});

// 👉 Cambiar etapa y enviar correo
app.post('/api/etapas', async (req, res) => {
  const { nombreCompleto, correo, etapa } = req.body;

  let mensaje = '';
  let asunto = '';

  switch (etapa) {
    case 'Pendiente':
      asunto = 'Tu solicitud ha sido recibida 📨';
      mensaje = `<p>Hola <strong>${nombreCompleto}</strong>, tu solicitud ha sido registrada.</p>`;
      break;
    case 'En proceso':
      asunto = 'Tu solicitud está en proceso 🛠️';
      mensaje = `<p>Hola <strong>${nombreCompleto}</strong>, tu solicitud se está atendiendo.</p>`;
      break;
    case 'Finalizado':
      asunto = '¡Tu solicitud ha sido finalizada! ✅';
      mensaje = `<p>Hola <strong>${nombreCompleto}</strong>, hemos terminado tu servicio.</p>`;
      break;
    default:
      asunto = 'Actualización de tu solicitud';
      mensaje = `<p>Hola <strong>${nombreCompleto}</strong>, tenemos noticias sobre tu solicitud.</p>`;
  }

  try {
    await axios.patch(
      `${process.env.SUPABASE_URL}/rest/v1/clientes?correo=eq.${correo}`,
      { etapa },
      {
        headers: {
          apikey: process.env.SUPABASE_KEY,
          Authorization: `Bearer ${process.env.SUPABASE_KEY}`,
          'Content-Type': 'application/json',
          Prefer: 'return=representation',
        }
      }
    );

    await axios.post('https://api.resend.com/emails', {
      from: 'onboarding@resend.dev',
      to: correo,
      subject: asunto,
      html: mensaje,
    }, {
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      }
    });

    res.status(200).json({ message: 'Etapa actualizada y correo enviado' });
  } catch (error) {
    console.error("❌ ERROR en /api/etapas:", error.response?.data || error.message);
    res.status(500).json({ message: 'Error al actualizar etapa o enviar correo' });
  }
});

// 👉 Guardar domicilio (el trigger en Supabase asigna cliente_id)
app.post('/api/domicilio', async (req, res) => {
  const {
    tipoDeServicio,
    fechaHora,
    direccionCliente,
    responsable,
    prioridad
  } = req.body;

  try {
    const response = await axios.post(
      `${process.env.SUPABASE_URL}/rest/v1/domicilio`,
      {
        tipoDeServicio,
        fechaHora,
        direccionCliente,
        responsable,
        prioridad
      },
      {
        headers: {
          apikey: process.env.SUPABASE_KEY,
          Authorization: `Bearer ${process.env.SUPABASE_KEY}`,
          'Content-Type': 'application/json',
          Prefer: 'return=representation',
        }
      }
    );

    res.status(200).json({
      message: '🏡 Domicilio guardado correctamente',
      data: response.data
    });
  } catch (error) {
    console.error("❌ ERROR en /api/domicilio:", error.response?.data || error.message);
    res.status(500).json({ message: 'Error al guardar domicilio' });
  }
});

// 👉 Guardar laboratorio
app.post('/api/laboratorio', async (req, res) => {
  const {
    cliente_id,
    equipo,
    tipoDeServicio,
    falla,
    reparacion,
    instalacion,
    garantia,
    prioridad,
    status
  } = req.body;

  console.log('📥 Datos recibidos:', req.body); // 👈 Esto ya lo tienes

  try {
    const response = await axios.post(
      `${process.env.SUPABASE_URL}/rest/v1/laboratorio`,
      {
        cliente_id,
        equipo,
        tipoDeServicio,
        falla,
        reparacion,
        instalacion,
        garantia,
        prioridad,
        status
      },
      {
        headers: {
          apikey: process.env.SUPABASE_KEY,
          Authorization: `Bearer ${process.env.SUPABASE_KEY}`,
          'Content-Type': 'application/json',
          Prefer: 'return=representation',
        }
      }
    );

    res.status(200).json({ message: '🔬 Laboratorio guardado con éxito', data: response.data });

  } catch (error) {
    // 🔴 Aquí es donde debes modificar el bloque catch:
    console.error("❌ ERROR en /api/laboratorio:", error.response?.data || error.message);
    
    // 👇 AGREGA ESTA RESPUESTA para que el frontend vea el error real:
    res.status(500).json({ 
      message: 'Error al guardar laboratorio',
      supabase: error.response?.data || error.message
    });
  }
});


// // 👉 Guardar laboratorio
// app.post('/api/laboratorio', async (req, res) => {
//   const {
//     cliente_id,
//     equipo,
//     tipoDeServicio,
//     falla,
//     reparacion,
//     instalacion,
//     garantia,
//     prioridad,
//     status
//   } = req.body;

//     console.log('📥 Datos recibidos:', req.body); // 👈 Añade esto

//   try {
//     const response = await axios.post(
//       `${process.env.SUPABASE_URL}/rest/v1/laboratorio`,
//       {
//         cliente_id,
//         equipo,
//         tipoDeServicio,
//         falla,
//         reparacion,
//         instalacion,
//         garantia,
//         prioridad,
//         status
//       },
//       {
//         headers: {
//           apikey: process.env.SUPABASE_KEY,
//           Authorization: `Bearer ${process.env.SUPABASE_KEY}`,
//           'Content-Type': 'application/json',
//           Prefer: 'return=representation',
//         }
//       }
//     );

    

//     res.status(200).json({ message: '🔬 Laboratorio guardado con éxito', data: response.data });
//   } catch (error) {
//     console.error("❌ ERROR en /api/laboratorio:", error.response?.data || error.message);
//     res.status(500).json({ message: 'Error al guardar laboratorio' });
//   }
// });

// 👉 Eliminar cliente y sus registros de laboratorio
app.delete('/api/clientes/:id', async (req, res) => {
  const clienteId = parseInt(req.params.id, 10); // 👈 Asegura que sea número entero

  if (isNaN(clienteId)) {
    return res.status(400).json({ message: 'ID de cliente inválido' });
  }

  console.log('🗑️ Eliminando cliente con ID:', clienteId);

  try {
    // 1. Eliminar registros de laboratorio
    const deleteLab = await axios.delete(
      `${process.env.SUPABASE_URL}/rest/v1/laboratorio?cliente_id=eq.${clienteId}`,
      {
        headers: {
          apikey: process.env.SUPABASE_KEY,
          Authorization: `Bearer ${process.env.SUPABASE_KEY}`,
          'Content-Type': 'application/json',
          Prefer: 'return=minimal',
        }
      }
    );

    console.log('✅ Registros de laboratorio eliminados:', deleteLab.status);

    // 2. Eliminar cliente
    const deleteCliente = await axios.delete(
      `${process.env.SUPABASE_URL}/rest/v1/clientes?id=eq.${clienteId}`,
      {
        headers: {
          apikey: process.env.SUPABASE_KEY,
          Authorization: `Bearer ${process.env.SUPABASE_KEY}`,
          'Content-Type': 'application/json',
          Prefer: 'return=minimal',
        }
      }
    );

    console.log('✅ Cliente eliminado:', deleteCliente.status);

    res.status(200).json({ message: 'Cliente eliminado con éxito' });
  } catch (error) {
    console.error("❌ ERROR eliminando cliente:", error.response?.data || error.message);
    res.status(500).json({ message: 'Error al eliminar cliente' });
  }
});


app.post('/api/cambiarEstado', async (req, res) => {
  const { id, nuevoEstado } = req.body;

  try {
    // 1. Actualizar estado
    const { data } = await axios.patch(
      `${process.env.SUPABASE_URL}/rest/v1/laboratorio?id=eq.${id}`,
      { estatus: nuevoEstado },
      {
        headers: {
          apikey: process.env.SUPABASE_KEY,
          Authorization: `Bearer ${process.env.SUPABASE_KEY}`,
          'Content-Type': 'application/json',
          Prefer: 'return=representation'
        }
      }
    );

    const laboratorio = data[0];

    // 2. Obtener correo del cliente
    const clienteId = laboratorio.cliente_id;

    const clienteRes = await axios.get(
      `${process.env.SUPABASE_URL}/rest/v1/clientes?id=eq.${clienteId}`,
      {
        headers: {
          apikey: process.env.SUPABASE_KEY,
          Authorization: `Bearer ${process.env.SUPABASE_KEY}`
        }
      }
    );

    const cliente = clienteRes.data[0];
    if (!cliente) throw new Error('Cliente no encontrado');

    // 3. Construir mensaje del correo
    let asunto = 'Actualización de estado';
    let mensaje = `<p>Hola <strong>${cliente.nombreCompleto}</strong>, tu estado ahora es: ${nuevoEstado}</p>`;

    // 4. Enviar correo con Resend
    await axios.post('https://api.resend.com/emails', {
      from: 'conexionpc@gmail.com',
      to: cliente.correo,
      subject: asunto,
      html: mensaje
    }, {
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json'
      }
    });

    res.status(200).json({ message: 'Estado actualizado y correo enviado' });
  } catch (error) {
    console.error("❌ ERROR cambiando estado:", error.response?.data || error.message);
    res.status(500).json({ message: 'Error al actualizar estado o enviar correo' });
  }
});

app.listen(3000, () => {
  console.log('✅ Servidor corriendo en http://localhost:3000');
});

//Bitacora
app.get('/api/laboratorio', async (req, res) => {
  try {
    const response = await axios.get(`${process.env.SUPABASE_URL}/rest/v1/laboratorio?select=id,status,created_at,equipo,falla`, {
      headers: {
        apikey: process.env.SUPABASE_KEY,
        Authorization: `Bearer ${process.env.SUPABASE_KEY}`
      }
    });

    res.status(200).json(response.data);
  } catch (error) {
    console.error("❌ ERROR obteniendo bitácora:", error.response?.data || error.message);
    res.status(500).json({ message: 'Error al obtener bitácora' });
  }
});



// Registro de usuario
app.post('/api/register', async (req, res) => {
  const { correo, contrasena } = req.body;

  if (!correo || !contrasena) {
    return res.status(400).json({ message: 'Correo y contraseña requeridos' });
  }

  try {
    // Verifica si ya existe
    const { data: existentes } = await axios.get(`${process.env.SUPABASE_URL}/rest/v1/login?correo=eq.${correo}`, {
      headers: {
        apikey: process.env.SUPABASE_KEY,
        Authorization: `Bearer ${process.env.SUPABASE_KEY}`
      }
    });

    if (existentes.length > 0) {
      return res.status(409).json({ message: 'El usuario ya existe' });
    }

    const hash = await bcrypt.hash(contrasena, 10);

    const { data } = await axios.post(
      `${process.env.SUPABASE_URL}/rest/v1/login`,
      {
        correo,
        contrasena: hash
      },
      {
        headers: {
          apikey: process.env.SUPABASE_KEY,
          Authorization: `Bearer ${process.env.SUPABASE_KEY}`,
          'Content-Type': 'application/json',
          Prefer: 'return=representation'
        }
      }
    );

    res.status(201).json({ message: 'Usuario registrado', data });
  } catch (error) {
    console.error('❌ Error en /api/register:', error.response?.data || error.message);
    res.status(500).json({ message: 'Error al registrar usuario' });
  }
});

//Login
app.post('/api/login', async (req, res) => {
  const { correo, contrasena} = req.body;

  try {
    const { data } = await axios.get(`${process.env.SUPABASE_URL}/rest/v1/login?correo=eq.${correo}&select=*`, {
      headers: {
        apikey: process.env.SUPABASE_KEY,
        Authorization: `Bearer ${process.env.SUPABASE_KEY}`
      }
    });

    const usuario = data[0];

    if (!usuario) return res.status(401).json({ message: 'Correo no registrado' });

    const match = await bcrypt.compare(contrasena, usuario.contrasena);

    if (!match) return res.status(401).json({ message: 'Contraseña incorrecta' });

    const token = jwt.sign(
  { id: usuario.id, correo: usuario.correo },
  process.env.JWT_SECRET, 
  { expiresIn: '2h' }
);

    res.status(200).json({ token, usuario: { id: usuario.id, correo: usuario.correo } });
  } catch (err) {
    console.error('Error en login:', err.message);
    res.status(500).json({ message: 'Error en el servidor' });
  }
});

//pdf salida atencion
function drawCampo(doc, label, value, x, y, width) {
  doc.font('Helvetica').fontSize(9).text(label, x, y);
  doc.rect(x, y + 12, width, 18).stroke();
  doc.font('Helvetica').fontSize(10).text(value || '', x + 5, y + 15, { width: width - 10 });
}

app.get('/api/pdf/laboratorio/:id', async (req, res) => {
  const { id } = req.params;

  try {
    // 🔍 Buscar datos en Supabase
    const { data: salida, error } = await supabase
      .from('laboratorio')
      .select(`*, clientes(*), ensambles(*), ensamble_componentes(nombre, serie)`)
      .eq('id', id)
      .single();

    if (error || !salida) {
      return res.status(404).json({ message: 'Salida no encontrada' });
    }

    const doc = new PDFDocument({ margin: 50 });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'inline; filename=salida_atencion.pdf');
    doc.pipe(res);

    // 📌 Logo y título
    const logoPath = path.join(__dirname, '../assets/logo.png');
    doc.image(logoPath, 50, 40, { width: 100 });
    doc.fontSize(10).text(`Fecha: ${new Date().toLocaleDateString()}`, 400, 50, { align: 'right' });
    doc.font('Helvetica-Bold').fontSize(16).text(`SALIDA DEL EQUIPO #${salida.id}`, 0, 100, { align: 'center' });

    // 📌 Datos del Cliente
    let y = 140;
    doc.font('Helvetica-Bold').fontSize(11).text('DATOS DEL CLIENTE', 0, y, { align: 'center' });
    y += 25;
    drawCampo(doc, 'Cliente', salida.clientes?.nombreCompleto, 50, y, 200);
    drawCampo(doc, 'Num. Control', salida.id, 300, y, 130);
    y += 25;
    drawCampo(doc, 'Dirección', salida.clientes?.direccion, 50, y, 380);
    y += 25;
    drawCampo(doc, 'Correo', salida.clientes?.correo, 50, y, 250);
    drawCampo(doc, 'Teléfono', salida.clientes?.telefono, 330, y, 130);

    // 📌 Datos del equipo
    y += 40;
    doc.font('Helvetica-Bold').fontSize(11).text('DATOS DEL EQUIPO', 0, y, { align: 'center' });
    y += 25;
    drawCampo(doc, 'Recibió', salida.entrego || 'TÉCNICO', 50, y, 200);
    drawCampo(doc, 'Fecha Salida', salida.fecha_salida || salida.created_at, 300, y, 180);
    y += 25;
    drawCampo(doc, 'Equipo', salida.equipo, 50, y, 200);
    drawCampo(doc, 'Marca', salida.marca, 300, y, 180);
    y += 25;
    drawCampo(doc, 'Modelo', salida.modelo, 50, y, 200);
    drawCampo(doc, 'Num. Serie', salida.numero_serie, 300, y, 180);
    y += 25;
    drawCampo(doc, 'Accesorios', salida.accesorios, 50, y, 430);
    y += 25;
    drawCampo(doc, 'Observaciones', salida.observaciones || salida.falla, 50, y, 430);

    // 🧩 Componentes del ensamble
    y += 40;
    doc.font('Helvetica-Bold').fontSize(11).text('REFACCIONES', 0, y, { align: 'center' });
    y += 25;
    doc.font('Helvetica-Bold').fontSize(9).text('Nombre', 50, y);
    doc.text('Serie', 300, y);
    y += 15;

    if (salida.ensamble_componentes?.length) {
      salida.ensamble_componentes.forEach((c) => {
        doc.font('Helvetica').fontSize(9).text(c.nombre || '', 50, y);
        doc.text(c.serie || '', 300, y);
        y += 15;
      });
    }

    // 📌 Condiciones
    y += 25;
    doc.font('Helvetica-Bold').fontSize(11).text('CONDICIONES DE ENTREGA', 0, y, { align: 'center' });
    y += 20;
    doc.font('Helvetica').fontSize(9).text(
      '- El cliente fue informado del estado del equipo tras la atención.\n' +
      '- Se realizó revisión de funcionamiento y se entrega a conformidad.',
      50, y, { width: 500, lineGap: 2 }
    );

    // 📌 Firma
    y += 50;
    doc.font('Helvetica').fontSize(10).text('_____________________________', 0, y, { align: 'center' });
    doc.font('Helvetica').fontSize(8).text('Firma de conformidad del Cliente', 0, y + 12, { align: 'center' });
    doc.font('Helvetica-Bold').fontSize(9).text(salida.clientes?.nombreCompleto, 0, y + 24, { align: 'center' });

    doc.end();
  } catch (err) {
    console.error('Error al generar PDF:', err.message);
    res.status(500).json({ message: 'Error interno al generar PDF' });
  }
});



const angularDist = 'C:/Users/niage/Downloads/sistemaDeReportes-Jennifer/dist/sistema-de-reportes/browser';

app.use(express.static(angularDist));

app.get('*', (req, res) => {
  res.sendFile(path.join(angularDist, 'index.html'));
});





// app.listen(4000, () => {
//   console.log('✅ App Angular servida en http://localhost:4000');
// });

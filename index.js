const express = require('express');
const cors = require('cors');
const axios = require('axios');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

// 👉 Guardar nuevo cliente
app.post('/api/clientes', async (req, res) => {
  const { nombreCompleto, direccion, telefono, correo, contacto, etapa } = req.body;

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
    tipoDeServicio,
    reparacion,
    instalacion,
    garantia,
    prioridad,
    status
  } = req.body;

  try {
    const response = await axios.post(
      `${process.env.SUPABASE_URL}/rest/v1/laboratorio`,
      {
        cliente_id,
        tipoDeServicio,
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
    console.error("❌ ERROR en /api/laboratorio:", error.response?.data || error.message);
    res.status(500).json({ message: 'Error al guardar laboratorio' });
  }
});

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
    await axios.patch(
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

    // Aquí podrías enviar correo si quieres...

    res.status(200).json({ message: 'Estado actualizado correctamente' });
  } catch (error) {
    console.error("❌ ERROR cambiando estado:", error.response?.data || error.message);
    res.status(500).json({ message: 'Error al actualizar estado' });
  }
});

app.listen(3000, () => {
  console.log('✅ Servidor corriendo en http://localhost:3000');
});

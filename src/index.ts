// src/index.ts
import express from 'express';
import cors from 'cors';
import { db } from './firebase';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// Ruta para crear encuesta
app.post('/encuestas', async (req, res) => {
  try {
    const nuevaEncuesta = req.body;
    const docRef = await db.collection('encuestas').add(nuevaEncuesta);
    res.status(201).json({ id: docRef.id });
  } catch (error) {
    console.error('Error al crear encuesta:', error);
    res.status(500).json({ error: 'Error al guardar encuesta' });
  }
});

// Ruta para obtener encuestas
app.get('/encuestas', async (_req, res) => {
  try {
    const snapshot = await db.collection('encuestas').get();
    const encuestas = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
    }));
    res.json(encuestas);
  } catch (error) {
    console.error('Error al obtener encuestas:', error);
    res.status(500).json({ error: 'Error al obtener encuestas' });
  }
});

// Ruta para votar
app.post('/votar', async (req, res) => {
  const { encuestaId, respuestas } = req.body;

  try {
    const encuestaRef = db.collection('encuestas').doc(encuestaId);
    const encuestaSnap = await encuestaRef.get();

    if (!encuestaSnap.exists) {
      return res.status(404).json({ error: 'Encuesta no encontrada' });
    }

    // Tipado explícito de la estructura
    type Opcion = string | { texto: string; votos: number };
    type Pregunta = {
      pregunta: string;
      opciones: Opcion[];
    };

    const encuestaData = encuestaSnap.data() as { preguntas: Pregunta[] };

    const preguntasActualizadas = encuestaData.preguntas.map((pregunta: Pregunta, index: number) => {
      const opcionVotada: string = respuestas[index];

      const opcionesActualizadas = pregunta.opciones.map((op: Opcion) => {
        if (typeof op === 'string') {
          return {
            texto: op,
            votos: op === opcionVotada ? 1 : 0,
          };
        }

        return {
          ...op,
          votos: op.texto === opcionVotada ? (op.votos || 0) + 1 : (op.votos || 0),
        };
      });

      return {
        ...pregunta,
        opciones: opcionesActualizadas,
      };
    });

    await encuestaRef.update({
      preguntas: preguntasActualizadas,
    });

    res.status(200).json({ mensaje: 'Voto registrado con éxito' });
  } catch (error) {
    console.error('Error al guardar voto:', error);
    res.status(500).json({ error: 'Error al guardar el voto' });
  }
});

app.listen(PORT, () => {
  console.log(`🟢 Servidor backend escuchando en http://localhost:${PORT}`);
});

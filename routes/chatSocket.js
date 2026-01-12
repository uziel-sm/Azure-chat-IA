const { AzureOpenAI } = require('openai');
const { getBearerTokenProvider, DefaultAzureCredential } = require('@azure/identity');

// --- CONFIGURACIÓN DE AZURE ---
const endpoint = process.env.AZURE_OPENAI_ENDPOINT;
const deployment = 'BMO'; // MI chat
const apiVersion = '2024-10-21';

// Autenticación
const credential = new DefaultAzureCredential();
const scope = 'https://cognitiveservices.azure.com/.default';
const azureADTokenProvider = getBearerTokenProvider(credential, scope);
const openai = new AzureOpenAI({ endpoint, azureADTokenProvider, deployment, apiVersion });

module.exports = (io) => {
  // Esto se ejecuta cada vez que alguien abre la página (una pestaña nueva)
  io.on('connection', (socket) => {
    console.log('Un usuario se conectó. ID:', socket.id);

    // Aquí guardamos el historial SOLO para ESTA pestaña
    let conversationHistory = [
        { role: 'system', content: 'You are a helpful assistant.' }
    ];

    // Escuchar cuando el cliente envía un mensaje ('chat message')
    socket.on('chat message', async (msg) => {
        try {
            // 1. Agregamos el mensaje del usuario al historial
            conversationHistory.push({ role: 'user', content: msg });

            // 2. Llamamos a Azure OpenAI
            const result = await openai.chat.completions.create({
                model: deployment,
                messages: conversationHistory,
            });

            const aiResponse = result.choices[0]?.message?.content || 'No response';

            // 3. Agregamos la respuesta de la IA al historial
            conversationHistory.push({ role: 'assistant', content: aiResponse });

            // 4. Enviamos la respuesta de vuelta al cliente ('chat response')
            // El "emit" es el callback por WebSocket
            socket.emit('chat response', aiResponse);

        } catch (error) {
            console.error("Error en Azure:", error);
            socket.emit('chat response', "Error: No pude conectar con la IA.");
        }
    });

    socket.on('disconnect', () => {
      console.log('Usuario desconectado:', socket.id);
    });
  });
};
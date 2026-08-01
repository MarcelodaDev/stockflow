const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');

// WhatsApp only initializes if ENABLE_WHATSAPP=true (set via environment variable).
// In production (Render), set ENABLE_WHATSAPP=false to skip Puppeteer/Chrome.
if (process.env.ENABLE_WHATSAPP !== 'true') {
    console.log('ℹ️  WhatsApp desactivado (ENABLE_WHATSAPP != true). Skipping initialization.');
    module.exports = {
        client: null,
        sendWhatsAppMessage: async () => false,
        isReady: () => false
    };
} else {
    const client = new Client({
        authStrategy: new LocalAuth(),
        puppeteer: {
            executablePath: process.env.CHROME_BIN || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
            args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage']
        }
    });

    let isReady = false;

    client.on('qr', (qr) => {
        console.log('--- ATENCIÓN: Por favor, escanea este código QR con el WhatsApp que enviará los mensajes ---');
        qrcode.generate(qr, { small: true });
    });

    client.on('ready', () => {
        isReady = true;
        console.log('✔️ El cliente de WhatsApp está listo para enviar mensajes.');
    });

    client.on('authenticated', () => {
        console.log('✔️ WhatsApp autenticado correctamente.');
    });

    client.on('auth_failure', msg => {
        console.error('❌ Fallo la autenticación en WhatsApp:', msg);
    });

    client.on('disconnected', (reason) => {
        isReady = false;
        console.log('❌ WhatsApp desconectado:', reason);
    });

    client.initialize();

    const sendWhatsAppMessage = async (phoneNumber, message) => {
        if (!isReady) {
            console.warn('⚠️ No se puede enviar el mensaje de WhatsApp. El cliente no está listo (quizás falta escanear el QR).');
            return false;
        }

        try {
            const cleanNumber = phoneNumber.replace(/[^0-9]/g, '');
            const chatId = `${cleanNumber}@c.us`;
            await client.sendMessage(chatId, message);
            console.log(`✔️ Mensaje de WhatsApp enviado a: ${cleanNumber}`);
            return true;
        } catch (error) {
            console.error('❌ Error enviando mensaje por WhatsApp:', error);
            return false;
        }
    };

    module.exports = {
        client,
        sendWhatsAppMessage,
        isReady: () => isReady
    };
}

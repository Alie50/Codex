require('dotenv').config();
const { Telegraf } = require('telegraf');
const { google } = require('googleapis');
const axios = require('axios');
const fs = require('fs-extra');
const path = require('path');

// Environment variables
const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const DRIVE_FOLDER_ID = process.env.GOOGLE_DRIVE_FOLDER_ID;
const SERVICE_ACCOUNT_PATH = process.env.GOOGLE_SERVICE_ACCOUNT_PATH || './service-account.json';
const TEMP_DIR = path.join(__dirname, 'temp');

// Ensure temp directory exists
fs.ensureDirSync(TEMP_DIR);

// Initialize Telegram bot
const bot = new Telegraf(BOT_TOKEN);

// Initialize Google Drive client with service account
let driveClient;

async function initGoogleDrive() {
  try {
    const auth = new google.auth.GoogleAuth({
      keyFile: SERVICE_ACCOUNT_PATH,
      scopes: ['https://www.googleapis.com/auth/drive.readonly'],
    });

    driveClient = google.drive({
      version: 'v3',
      auth,
    });

    console.log('✅ Google Drive client initialized successfully');
  } catch (error) {
    console.error('❌ Failed to initialize Google Drive client:', error.message);
    console.error('Make sure service-account.json is correctly configured');
    process.exit(1);
  }
}

// Get all audio files from Google Drive folder
async function getAudioFiles(folderId, pageToken = null) {
  try {
    const query = `'${folderId}' in parents and mimeType contains 'audio/' and trashed = false`;
    
    const response = await driveClient.files.list({
      q: query,
      fields: 'nextPageToken, files(id, name, mimeType, size, webContentLink)',
      pageSize: 20,
      pageToken: pageToken,
      orderBy: 'name',
    });

    return response.data;
  } catch (error) {
    console.error('Error fetching audio files:', error.message);
    throw error;
  }
}

// Search audio files by name
async function searchAudioFiles(folderId, searchQuery) {
  try {
    const query = `'${folderId}' in parents and mimeType contains 'audio/' and trashed = false and name contains '${searchQuery}'`;
    
    const response = await driveClient.files.list({
      q: query,
      fields: 'files(id, name, mimeType, size, webContentLink)',
      pageSize: 20,
      orderBy: 'name',
    });

    return response.data.files;
  } catch (error) {
    console.error('Error searching audio files:', error.message);
    throw error;
  }
}

// Download file from Google Drive
async function downloadFile(fileId, fileName) {
  try {
    const destPath = path.join(TEMP_DIR, fileName);
    
    const response = await driveClient.files.get(
      { fileId, alt: 'media' },
      { responseType: 'stream' }
    );

    const writer = fs.createWriteStream(destPath);
    
    return new Promise((resolve, reject) => {
      response.data
        .on('end', () => resolve(destPath))
        .on('error', (err) => reject(err))
        .pipe(writer);
    });
  } catch (error) {
    console.error('Error downloading file:', error.message);
    throw error;
  }
}

// Clean up temporary files
function cleanupTempFiles() {
  try {
    const files = fs.readdirSync(TEMP_DIR);
    files.forEach(file => {
      const filePath = path.join(TEMP_DIR, file);
      fs.unlinkSync(filePath);
    });
  } catch (error) {
    console.error('Error cleaning temp files:', error.message);
  }
}

// Format file size
function formatFileSize(bytes) {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

// Get file extension from MIME type
function getExtension(mimeType) {
  const mimeMap = {
    'audio/mpeg': '.mp3',
    'audio/wav': '.wav',
    'audio/ogg': '.ogg',
    'audio/flac': '.flac',
    'audio/aac': '.aac',
    'audio/mp4': '.m4a',
    'audio/x-m4a': '.m4a',
    'audio/midi': '.mid',
    'audio/x-wav': '.wav',
    'audio/amr': '.amr',
    'audio/webm': '.webm',
  };
  return mimeMap[mimeType] || '.audio';
}

// Build inline keyboard for file selection
function buildFileKeyboard(files, action) {
  const keyboard = [];
  
  files.forEach((file, index) => {
    keyboard.push([
      {
        text: `🎵 ${file.name}`,
        callback_data: `${action}_${index}`,
      },
    ]);
  });

  return keyboard;
}

// /start command
bot.start((ctx) => {
  const welcomeMessage = `
🎵 *مرحباً بك في بوت الصوتيات من Google Drive!*

يمكنك استخدام الأوامر التالية:

🔹 /list - عرض جميع الملفات الصوتية
🔹 /search [اسم الملف] - البحث عن ملف صوتي
🔹 /help - عرض هذه المساعدة

مثال:
/search song

أو ببساطة أرسل اسم الملف الذي تريد البحث عنه.
  `;

  ctx.replyWithMarkdown(welcomeMessage);
});

// /help command
bot.help((ctx) => {
  const helpMessage = `
📖 *دليل الاستخدام*

*الأوامر المتاحة:*

🔹 /start - بدء البوت وعرض الرسالة الترحيبية
🔹 /list - عرض قائمة بجميع الملفات الصوتية المتاحة
🔹 /search [اسم الملف] - البحث عن ملف صوتي معين
🔹 /help - عرض هذه المساعدة

*كيفية الاستخدام:*
1. استخدم /list لرؤية جميع الملفات
2. أو استخدم /search متبوعاً باسم الملف
3. اختر الملف المطلوب من القائمة
4. سيقوم البوت بإرسال الملف الصوتي إليك

*ملاحظات:*
- يدعم البوت صيغ صوتية متعددة (MP3, WAV, OGG, FLAC, etc.)
- يتم تحميل الملفات مؤقتاً ثم حذفها بعد الإرسال
  `;

  ctx.replyWithMarkdown(helpMessage);
});

// /list command
bot.command('list', async (ctx) => {
  await ctx.reply('🔍 جاري تحميل قائمة الملفات الصوتية...');
  
  try {
    const data = await getAudioFiles(DRIVE_FOLDER_ID);
    const files = data.files;

    if (!files || files.length === 0) {
      return ctx.reply('❌ لا توجد ملفات صوتية في المجلد المحدد.');
    }

    const message = `📁 *عدد الملفات الصوتية:* ${files.length}\n\nاختر ملفاً من القائمة:`;
    
    const keyboard = buildFileKeyboard(files, 'list');
    
    ctx.editMessageText(message, {
      parse_mode: 'Markdown',
      reply_markup: {
        inline_keyboard: keyboard,
      },
    });
  } catch (error) {
    ctx.reply('❌ حدث خطأ أثناء تحميل القائمة. حاول مرة أخرى.');
    console.error('List command error:', error);
  }
});

// /search command
bot.command('search', async (ctx) => {
  const searchQuery = ctx.message.text.split(' ').slice(1).join(' ');
  
  if (!searchQuery) {
    return ctx.reply('⚠️ يرجى كتابة اسم الملف للبحث عنه.\nمثال: /search song');
  }

  await ctx.reply(`🔍 جاري البحث عن: "${searchQuery}"...`);
  
  try {
    const files = await searchAudioFiles(DRIVE_FOLDER_ID, searchQuery);

    if (!files || files.length === 0) {
      return ctx.reply(`❌ لم يتم العثور على ملفات تطابق: "${searchQuery}"`);
    }

    const message = `📁 *عدد النتائج:* ${files.length}\n\nاختر ملفاً:`;    
    const keyboard = buildFileKeyboard(files, 'search');
    
    ctx.replyWithMarkdown(message, {
      reply_markup: {
        inline_keyboard: keyboard,
      },
    });
  } catch (error) {
    ctx.reply('❌ حدث خطأ أثناء البحث. حاول مرة أخرى.');
    console.error('Search command error:', error);
  }
});

// Handle text messages as search
bot.on('text', async (ctx) => {
  const searchQuery = ctx.message.text.trim();
  
  if (searchQuery.length < 2) {
    return;
  }

  await ctx.reply(`🔍 جاري البحث عن: "${searchQuery}"...`);
  
  try {
    const files = await searchAudioFiles(DRIVE_FOLDER_ID, searchQuery);

    if (!files || files.length === 0) {
      return ctx.reply(`❌ لم يتم العثور على ملفات تطابق: "${searchQuery}"`);
    }

    const message = `📁 *عدد النتائج:* ${files.length}\n\nاختر ملفاً:`;
    const keyboard = buildFileKeyboard(files, 'search');
    
    ctx.replyWithMarkdown(message, {
      reply_markup: {
        inline_keyboard: keyboard,
      },
    });
  } catch (error) {
    ctx.reply('❌ حدث خطأ أثناء البحث. حاول مرة أخرى.');
    console.error('Text search error:', error);
  }
});

// Handle callback queries (file selection)
bot.action(/^(list|search)_\d+$/, async (ctx) => {
  const callbackData = ctx.callbackQuery.data;
  const [action, index] = callbackData.split('_');
  const fileIndex = parseInt(index);

  await ctx.answerCbQuery('جاري تحميل الملف...');

  try {
    // Re-fetch files based on action
    let files;
    if (action === 'list') {
      const data = await getAudioFiles(DRIVE_FOLDER_ID);
      files = data.files;
    } else {
      // For search, we need to re-run the search - this is a limitation
      // In production, you might want to store search results in memory
      ctx.reply('⚠️ يرجى إعادة البحث لاختيار الملف.');
      return;
    }

    if (!files || fileIndex >= files.length) {
      return ctx.reply('❌ الملف المطلوب غير متوفر.');
    }

    const file = files[fileIndex];
    
    // Send downloading message
    const loadingMsg = await ctx.reply(`⬇️ جاري تحميل: ${file.name}\n⏳ قد يستغرق بضع ثوانٍ...`);

    // Download the file
    const downloadedPath = await downloadFile(file.id, file.name);
    
    // Send the audio file
    await ctx.replyWithAudio(
      { source: downloadedPath },
      {
        caption: `🎵 *${file.name}*\n📊 الحجم: ${formatFileSize(parseInt(file.size || 0))}\n🎼 النوع: ${file.mimeType}`,
        parse_mode: 'Markdown',
        title: path.basename(file.name, path.extname(file.name)),
        performer: 'Google Drive',
      }
    );

    // Delete loading message
    await ctx.telegram.deleteMessage(ctx.chat.id, loadingMsg.message_id);

    // Clean up temp file
    fs.unlinkSync(downloadedPath);

  } catch (error) {
    console.error('File download error:', error);
    ctx.reply('❌ حدث خطأ أثناء تحميل الملف. حاول مرة أخرى.');
  }
});

// Error handling
bot.catch((err, ctx) => {
  console.error('Bot error:', err);
  ctx.reply('❌ حدث خطأ غير متوقع. حاول مرة أخرى لاحقاً.');
});

// Start the bot
async function startBot() {
  try {
    await initGoogleDrive();
    cleanupTempFiles();
    
    console.log('🤖 Starting Telegram bot...');
    await bot.launch();
    
    console.log('✅ Bot is running successfully!');
    console.log(`📁 Monitoring folder ID: ${DRIVE_FOLDER_ID}`);
    console.log('Press Ctrl+C to stop the bot');
    
    // Graceful stop
    process.once('SIGINT', () => {
      console.log('\n🛑 Stopping bot...');
      cleanupTempFiles();
      bot.stop('SIGINT');
    });
    
  } catch (error) {
    console.error('❌ Failed to start bot:', error.message);
    process.exit(1);
  }
}

// Start the application
startBot();

module.exports = { bot };

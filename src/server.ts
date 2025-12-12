import { createApp } from './app';

const PORT = process.env.PORT || 3000;

const app = createApp();

app.listen(PORT, () => {
  console.log('\n' + '='.repeat(60));
  console.log('🚀 Product Stock Microservice API');
  console.log('='.repeat(60));
  console.log(`📡 Server running on: http://localhost:${PORT}`);
  console.log(`🏥 Health check: http://localhost:${PORT}/health`);
  console.log(`🔐 Authentication: Bearer token required`);
  console.log('='.repeat(60) + '\n');
});

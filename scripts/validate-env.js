#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

const envPath = path.join(__dirname, '..', '.env.local');
const envExamplePath = path.join(__dirname, '..', '.env.example');

function checkEnvFile() {
  if (!fs.existsSync(envPath)) {
    console.error('❌ .env.local file not found!');
    console.log('📋 Copy .env.example to .env.local and fill in your credentials:');
    console.log('   cp .env.example .env.local');
    process.exit(1);
  }

  const envContent = fs.readFileSync(envPath, 'utf8');
  const requiredVars = [
    'PIPEDREAM_CLIENT_ID',
    'PIPEDREAM_CLIENT_SECRET', 
    'NEXT_PUBLIC_PIPEDREAM_PROJECT_ID'
  ];

  const missingVars = requiredVars.filter(varName => {
    const match = envContent.match(new RegExp(`^${varName}=(.+)$`, 'm'));
    return !match || match[1].includes('<') || match[1].trim() === '';
  });

  if (missingVars.length > 0) {
    console.error('❌ Missing required environment variables:');
    missingVars.forEach(varName => console.log(`   - ${varName}`));
    console.log('\n📋 Update your .env.local file with the correct values.');
    process.exit(1);
  }

  console.log('✅ Environment configuration looks good!');
}

function main() {
  console.log('🔧 PCO → GHL Integration Environment Check\n');
  checkEnvFile();
  console.log('🚀 Ready to start development server!');
}

if (require.main === module) {
  main();
}
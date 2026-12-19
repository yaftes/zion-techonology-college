// Run this in your browser console (F12)

// 1. Check current session
const data = JSON.parse(localStorage.getItem('zion_cms_data_v1'));
console.log('Current Role:', data.settings.currentSession?.role);
console.log('Current User:', data.settings.currentSession?.name);

// 2. If you're logged in as Institution Administrator, their ID should be 'adm-0006'
const institutionAdmin = data.admins.find(a => a.role === 'Institution Administrator');
console.log('Institution Admin:', institutionAdmin);

// 3. Force logout and require fresh login
data.settings.currentSession = null;
localStorage.setItem('zion_cms_data_v1', JSON.stringify(data));
console.log('✅ Session cleared. Please refresh and login again.');

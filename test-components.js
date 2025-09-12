// Test script to verify interactive components are working
console.log('=== TodoPro Component Test ===');

// Test basic functionality
console.log('Testing taskManager:', window.taskManager ? '✅ Available' : '❌ Missing');
console.log('Testing navigation:', window.navigation ? '✅ Available' : '❌ Missing');

// Test page managers
console.log('Testing analytics:', window.analytics ? '✅ Available' : '❌ Missing');
console.log('Testing categoriesManager:', window.categoriesManager ? '✅ Available' : '❌ Missing');
console.log('Testing calendarManager:', window.calendarManager ? '✅ Available' : '❌ Missing');
console.log('Testing remindersManager:', window.remindersManager ? '✅ Available' : '❌ Missing');
console.log('Testing subtasksManager:', window.subtasksManager ? '✅ Available' : '❌ Missing');
console.log('Testing archivesManager:', window.archivesManager ? '✅ Available' : '❌ Missing');

// Test mobile menu functionality
const sidebar = document.getElementById('sidebar');
const hamburgerBtn = document.querySelector('.sidebar-open-btn');
console.log('Testing sidebar element:', sidebar ? '✅ Found' : '❌ Missing');
console.log('Testing hamburger button:', hamburgerBtn ? '✅ Found' : '❌ Missing');

// Test if sections have content
const sections = ['analytics', 'categories', 'calendar', 'reminders', 'subtasks', 'archives'];
sections.forEach(section => {
  const element = document.getElementById(section);
  const hasContent = element && element.innerHTML.trim().length > 0;
  console.log(`Testing ${section} section:`, hasContent ? '✅ Has content' : '❌ Empty or missing');
});

console.log('=== Test Complete ===');
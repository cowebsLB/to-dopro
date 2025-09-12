# TodoPro - Advanced Task Management

A comprehensive, modern todo list application with advanced productivity features, built with vanilla JavaScript, Tailwind CSS, and Chart.js.

![TodoPro Preview](https://via.placeholder.com/800x400/1a1a1a/ffffff?text=TodoPro+Preview)

## ✨ Features

### Core Functionality

- ✅ **Task Management**: Create, edit, delete, and organize tasks
- ✅ **Categories**: Organize tasks into custom categories with colors and icons
- ✅ **Priority Levels**: Set High, Medium, and Low priority tasks
- ✅ **Due Dates**: Set deadlines with visual indicators for overdue tasks
- ✅ **Subtasks**: Break down complex tasks into manageable subtasks
- ✅ **Task Completion**: Mark tasks as complete with visual feedback

### Extra Tips

- 📊 **Analytics Dashboard**: Comprehensive productivity analytics with charts
- 📅 **Calendar View**: Visual calendar for task scheduling and planning
- 🔔 **Reminders**: Set notifications and recurring reminders
- 📈 **Goals Tracking**: Set and track progress towards personal goals
- 📚 **History**: Detailed activity history and productivity insights
- 🗂️ **Archives**: Archive completed tasks for future reference
- 🎨 **Custom Themes**: Beautiful glass morphism design with gradients
- 📱 **Mobile Responsive**: Optimized for all device sizes
- 🔄 **Offline Support**: Service worker for offline functionality
- 💾 **Data Export**: Export tasks in JSON, CSV, and text formats
- 🎯 **Drag & Drop**: Intuitive task reordering
- ⌨️ **Keyboard Shortcuts**: Power user shortcuts for efficiency

### User Experience

- 🌙 **Dark Mode**: Automatic dark theme with manual toggle
- 🎨 **Modern UI**: Glass morphism effects and smooth animations
- 📊 **Real-time Stats**: Live dashboard with completion rates and streaks
- 🔍 **Smart Search**: Filter and search through tasks instantly
- 📱 **Progressive Web App**: Installable on mobile devices
- 🎵 **Sound Notifications**: Optional audio feedback for actions

## 🚀 Quick Start

### Prerequisites

- Modern web browser (Chrome, Firefox, Safari, Edge)
- No server required - runs entirely in the browser

### Installation

1. **Clone the repository**

   ```bash
   git clone https://github.com/yourusername/todopro.git
   cd todopro
   ```

2. **Open in browser**
   - Open `index.html` in your web browser
   - Or use a local server for better experience:

   ```bash
   # Using Python
   python -m http.server 8000
   # If 8000 is busy, try another port
   python -m http.server 8001
   
   # Using Node.js
   npx serve .
   
   # Using PHP
   php -S localhost:8000
   ```

3. **Start using TodoPro!**
   - The app works entirely offline after first load
   - Data is automatically saved to your browser's local storage

## 🛠️ Technologies Used

### Frontend

- **Vanilla JavaScript (ES6+)**: Core application logic
- **Tailwind CSS**: Utility-first CSS framework
- **Chart.js**: Data visualization and analytics charts
- **Font Awesome**: Icons and visual elements
- **Inter Font**: Modern typography

### Architecture

- **Modular Design**: Separated concerns with dedicated modules
- **Service Worker**: Offline caching and PWA features
- **Local Storage**: Client-side data persistence
- **Event-Driven**: Loose coupling between components

### Development Tools

- **ESLint**: Code quality and consistency
- **Prettier**: Code formatting
- **Git**: Version control
- **VS Code**: Development environment

## 📁 Project Structure

```text
todopro/
├── index.html              # Main HTML file
├── sw.js                   # Service worker for PWA
├── css/
│   └── custom-theme.css    # Custom styling and themes
├── js/
│   ├── app-new.js          # Main application initialization
│   ├── config.js           # Global configuration
│   ├── storage.js          # Data persistence layer
│   ├── utils.js            # Utility functions
│   ├── theme.js            # Theme management
│   ├── modal.js            # Modal dialog system
│   ├── taskManager.js      # Core task management
│   ├── navigation.js       # Navigation and routing
│   ├── dashboard.js        # Dashboard and statistics
│   ├── analytics.js        # Analytics (legacy)
│   ├── pages/
│   │   ├── analytics.js    # Advanced analytics page
│   │   ├── calendar.js     # Calendar view
│   │   └── categories.js   # Category management
│   ├── archives.js         # Archive management
│   ├── goals.js            # Goal tracking
│   ├── history.js          # Activity history
│   ├── reminders.js        # Reminder system
│   ├── subtasks.js         # Subtask management
│   └── [other modules...]
└── README.md               # This file
```

## 🎯 Usage Guide

### Getting Started

1. **Add Your First Task**: Click the floating action button (+) or use Ctrl+N
2. **Organize with Categories**: Create categories in the Categories section
3. **Set Priorities**: Use High/Medium/Low priority levels
4. **Schedule Tasks**: Add due dates in the Calendar view
5. **Track Progress**: Monitor your productivity in Analytics

### Keyboard Shortcuts

- `Ctrl+N`: Add new task
- `Ctrl+F`: Focus search
- `Ctrl+/`: Show keyboard shortcuts
- `Escape`: Close modals
- `Enter`: Save current action

### Advanced Tips

- **Bulk Actions**: Select multiple tasks for batch operations
- **Export Data**: Download your tasks in various formats
- **Goal Setting**: Set measurable objectives and track progress
- **Reminders**: Get notified about important tasks
- **Analytics**: View detailed productivity insights

## 🔧 Configuration

### Service Worker

The app includes a service worker (`sw.js`) for offline functionality. It caches:

- Core application files
- External libraries (Tailwind, Font Awesome, Chart.js)
- User data (stored in localStorage)

### Browser Support

- Chrome 80+
- Firefox 75+
- Safari 13+
- Edge 80+

### Storage

- Uses browser localStorage for data persistence
- Automatic backup and recovery
- Export/import functionality for data portability

## ☁️ Supabase Cloud Sync & Auth

TodoPro now supports cloud sync and authentication via Supabase!

### Setup Steps

1. **Create a Supabase project** at [supabase.com](https://supabase.com/)
2. **Add tables** for `tasks`, `categories`, and `reminders` with at least these columns:
   - `id` (text, primary key)
   - `user_id` (text)
   - Other fields as needed (see code for schema)
3. **Enable Row Level Security (RLS)** and set policies so users can only access their own data.
4. **Get your Supabase URL and anon key** from your project settings.
5. **Set Netlify environment variables**:
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`
6. **Deploy to Netlify**. The app will auto-detect env vars and connect to Supabase.

### Authentication
- On first visit, users see a login/signup modal.
- Auth is handled via Supabase Auth (email/password).
- After login, all tasks, categories, and reminders sync to the cloud.
- Local data is migrated to Supabase on first login.

### Offline Support
- If offline, changes are saved locally and synced when back online.
- Toast notifications indicate online/offline status.

### Environment Variables
Set these in Netlify:
```
SUPABASE_URL=your-supabase-url
SUPABASE_ANON_KEY=your-supabase-anon-key
```

### Deployment
- Just deploy to Netlify (or any static host that supports env vars).
- No backend code required!

---

## 🚀 Deployment

### GitHub Pages

1. Push to GitHub repository
2. Go to Settings → Pages
3. Select "Deploy from a branch"
4. Choose main/master branch
5. Access at `https://yourusername.github.io/todopro`

### Netlify/Vercel

1. Connect your GitHub repository
2. Deploy automatically on push
3. Get a custom domain if desired

#### Netlify functions (optional)

To enable webhook notifications to Slack/Discord/Teams without exposing secrets in the browser:

- Place your function in `functions/notify.js` (already included)
- Configure environment variables in Netlify site settings:
   - `SLACK_WEBHOOK_URL`
   - `DISCORD_WEBHOOK_URL`
   - `TEAMS_WEBHOOK_URL`
- Ensure the client is pointing to `/.netlify/functions/notify` (default in `js/config.js`)

The Reminders page and Integrations panel can send test payloads to this endpoint.

### Integrations Setup

Configure keys in `js/config.js` under `TodoApp.constants.INTEGRATIONS`:

- Google Analytics 4: set `GA_MEASUREMENT_ID`
- Sentry: set `SENTRY_DSN`
- EmailJS: set `EMAILJS_PUBLIC_KEY`, `EMAILJS_SERVICE_ID`, `EMAILJS_TEMPLATE_ID`
- Push (OneSignal): set `PUSH_PROVIDER` to `onesignal` and `ONESIGNAL_APP_ID`
- Webhook endpoint: adjust `WEBHOOK_ENDPOINT` if deploying elsewhere

In the app, go to the Integrations section to view status and run test actions.

### Manual Deployment

- Upload all files to any web server
- No server-side processing required
- Works with any static hosting service

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Development Guidelines

- Follow ES6+ JavaScript standards
- Use descriptive commit messages
- Test across multiple browsers
- Maintain modular architecture
- Document new features

## 📝 Known Issues & Future Plans

### Current Limitations

- No user authentication (local-only)
- Limited collaboration features
- No cloud synchronization
- Basic reminder notifications only

### Planned Features

- [ ] User accounts and cloud sync
- [ ] Team collaboration
- [ ] Advanced reporting
- [ ] Mobile app versions
- [ ] Integration with calendar apps
- [ ] Voice input for tasks
- [ ] Advanced automation rules

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **Tailwind CSS** for the amazing utility-first framework
- **Chart.js** for beautiful data visualizations
- **Font Awesome** for comprehensive icon library
- **Inter Font** for modern typography
- Open source community for inspiration and tools

## 📞 Support

If you find this project helpful, please:

- ⭐ Star the repository
- 🐛 Report bugs or issues
- 💡 Suggest new features
- 📖 Contribute to documentation

---

Built with ❤️ using modern web technologies.

Last updated: September 2025.

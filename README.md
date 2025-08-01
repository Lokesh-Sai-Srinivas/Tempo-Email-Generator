# Temp Email Client

A temporary email client built with React, Express, and 1secMAIL API. This application allows users to generate temporary email addresses, receive emails, and view message contents in a clean, modern interface.

## Features

- 🚀 Generate temporary email addresses instantly
- 📨 Receive and view emails in real-time
- 🔄 Automatic email polling (every 15 seconds)
- 🌓 Light/Dark theme support
- 📱 Responsive design for all screen sizes
- 📋 Copy email address to clipboard with one click
- 🗑️ Delete email addresses when no longer needed

## Tech Stack

- **Frontend**: React, Tailwind CSS, React Icons
- **Backend**: Node.js, Express
- **Email Service**: 1secMAIL API (via proxy)
- **State Management**: React Hooks (useState, useEffect, useCallback, useMemo)
- **Build Tool**: Vite

## Prerequisites

- Node.js (v14 or higher)
- npm or yarn

## Getting Started

### 1. Clone the Repository

```bash
git clone https://github.com/yourusername/temp-email-client.git
cd temp-email-client
```

### 2. Install Dependencies

#### Frontend
```bash
cd frontend
npm install
```

#### Backend
```bash
cd ../backend
npm install
```

### 3. Start the Development Servers

#### Backend Server
```bash
# From the backend directory
npm start
```

#### Frontend Development Server
```bash
# From the frontend directory
npm run dev
```

The application should now be running at `http://localhost:5173`

## Project Structure

```
temp-email-client/
├── backend/               # Express server
│   ├── index.js          # Main server file
│   ├── package.json      # Backend dependencies
│   └── ...
├── frontend/             # React application
│   ├── public/           # Static files
│   ├── src/              # Source files
│   │   ├── components/   # React components
│   │   ├── hooks/        # Custom React hooks
│   │   ├── services/     # API services
│   │   └── ...
│   ├── package.json      # Frontend dependencies
│   └── ...
└── README.md            # This file
```

## Available Scripts

### Frontend
- `npm run dev` - Start the development server
- `npm run build` - Build for production
- `npm run preview` - Preview the production build

### Backend
- `npm start` - Start the backend server
- `npm run dev` - Start in development mode with nodemon

## Environment Variables

### Backend
Create a `.env` file in the backend directory with the following variables:

```env
PORT=5000
NODE_ENV=development
```

## How It Works

1. **Email Generation**: When a user generates a new email, the frontend makes a request to our backend, which then calls the 1secMAIL API to create a new temporary email address.

2. **Email Polling**: The frontend polls the backend every 15 seconds to check for new messages. The backend acts as a proxy to the 1secMAIL API.

3. **Message Viewing**: When a user selects a message, the frontend requests the full message content from the backend, which fetches it from the 1secMAIL API.

## Security Considerations

- All email addresses and messages are temporary and managed by the 1secMAIL service
- The backend acts as a proxy to avoid CORS issues and to protect API keys
- No personal data is stored permanently

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Acknowledgments

- [1secMAIL](https://www.1secmail.com/) for providing the temporary email service
- [React](https://reactjs.org/) and [Express](https://expressjs.com/) for the framework
- [Tailwind CSS](https://tailwindcss.com/) for styling

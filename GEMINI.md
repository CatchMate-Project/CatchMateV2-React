# CatchMate Frontend

CatchMate is a web service designed to help baseball fans find companions ("mates") for watching KBO games live at the stadium.

## Project Overview

- **Service**: 스포츠 팬들을 위한 직관 메이트 매칭 서비스.
- **Frontend Stack**: 
  - **Framework**: React 18 (TypeScript)
  - **Build Tool**: Vite
  - **State Management**: Zustand
  - **Data Fetching**: TanStack Query (React Query) v5
  - **Routing**: React Router Dom v6
  - **Styling**: Tailwind CSS
  - **API Client**: Axios
  - **Real-time**: STOMP via WebSocket / SockJS
  - **Validation**: React Hook Form + Zod

## Directory Structure

- `src/components/`: Reusable UI components, categorized by domain (auth, board, chat, team, etc.).
- `src/features/`: Domain-specific business logic, including API service functions and custom hooks (using React Query).
- `src/pages/`: Page-level components mapped to application routes.
- `src/providers/`: Context providers like `RealtimeProvider` for global functionality.
- `src/stores/`: Zustand stores for global state (authentication, theme, toasts).
- `src/types/`: TypeScript interfaces and types for API responses and internal models.
- `src/lib/`: Library configurations and utility functions (Axios setup, KBO team data, etc.).
- `docs/`: Supplemental documentation, including the `API_GUIDE.md`.
- `public/teams/`: SVG logos for KBO teams.

## Building and Running

### Development
```bash
npm install
npm run dev
```
Starts the Vite development server.

### Production Build
```bash
npm run build
```
Compiles TypeScript and builds the application for production.

### Type Checking
```bash
npm run typecheck
```
Runs the TypeScript compiler in `noEmit` mode to verify types.

## Development Conventions

### 1. Data Fetching (React Query)
Follow the established query key patterns for consistency:
- `['users', 'profile']`
- `['boards', 'list', filters]`
- `['boards', 'detail', boardId]`
- `['chat', 'rooms']`
- `['notifications', 'unread']`

### 2. State Management
- Use **Zustand** for global UI state (e.g., `authStore`, `themeStore`, `toastStore`).
- Use **React Query** for all server-side state.

### 3. Authentication
- **AccessToken**: Stored in memory via `authStore`.
- **RefreshToken**: Handled via HttpOnly cookies (not accessible by JS).
- **Auto-Refresh**: Managed by an Axios interceptor in `src/lib/axios.ts`.

### 4. Real-time Communication
- Handled through `RealtimeProvider` using STOMP.
- Subscriptions are typically managed at the component or provider level using the `useChatRoom` hook or similar.

### 5. Styling
- Use **Tailwind CSS** classes.
- Follow the custom theme colors (e.g., `bg-stadium-50`, `dark:bg-stadium-950`).

### 6. API Integration
- Refer to `docs/API_GUIDE.md` for detailed endpoint information and DTO structures.
- All API services should be defined in `src/features/{domain}/api.ts`.
- Corresponding hooks should be in `src/features/{domain}/hooks.ts`.

## Core Features
- **OAuth Login**: Kakao, Naver, Google, Apple.
- **Board**: Create and search for "mate" recruitment posts with game details.
- **Enrollment**: Apply to join a game mate group; manage applicants (accept/reject).
- **Chat**: Real-time 1:1 and group chat for accepted mates.
- **Notifications**: Real-time push notifications for application status and messages.
- **Admin**: Dashboard for managing users, reports, and inquiries.

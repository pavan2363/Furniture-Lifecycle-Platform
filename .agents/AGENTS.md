# Engineering Standards & Agent Directives - Furniture LifeCycle

This document defines the mandatory guidelines and conventions for development on the Furniture LifeCycle platform.

---

## 🎨 Design & Frontend Guidelines

1. **Aesthetic Standards**:
   - Deliver rich, premium visual interfaces using modern dark/light mode balance, sleek gradients, crisp typography, and smooth micro-animations.
   - Avoid plain browser defaults or unstyled generic components.
2. **Component Architecture**:
   - Maintain modular functional components inside `client/src/components/`.
   - Separate pages into `client/src/pages/`.
   - Use Lucide React icons for visual clarity.
3. **State Management & Async Data**:
   - Keep transient form/UI state localized.
   - Use Axios with centralized request error handlers for REST endpoints.

---

## ⚡ Backend & API Standards

1. **Express & REST API Conventions**:
   - All backend API endpoints MUST be prefixed with `/api/v1/` or `/api/`.
   - Standard response envelope format:
     ```json
     {
       "success": true,
       "message": "Human readable summary",
       "data": {}
     }
     ```
2. **Error Handling**:
   - Wrap async controller functions in an `asyncHandler` wrapper or standard `try/catch`.
   - Always return appropriate HTTP status codes (`400 Bad Request`, `401 Unauthorized`, `404 Not Found`, `500 Server Error`).

---

## 🛡 Security & Environment

1. **Environment Variables**:
   - Never commit real credentials, API tokens, or database URIs.
   - Update `.env.example` whenever a new environment variable is introduced.

---

## 🧪 Verification Standard

1. **Mandatory Runtime Verification**:
   - Never declare a feature or phase complete without executing runtime tests and visually verifying the interface.

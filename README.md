# Chitkara Full Stack Engineering Challenge

A full-stack Node.js and JavaScript web application that processes hierarchical relationships, resolves multi-parent (diamond) constraints, detects cycles, and renders interactive visual trees.

## Features

- **Robust REST API (`POST /bfhl`)**:
  - Validates format (must match `X->Y` uppercase pattern).
  - Handles duplicate edge detection.
  - Resolves multi-parent (diamond) graphs (first parent wins, subsequent parent edges for the child are silently discarded).
  - Automatically identifies Weakly Connected Components.
  - Detects cycle components and marks them without rendering a tree or depth.
  - Calculates depth (number of nodes on longest path) for tree structures.
  - Provides a complete summary (total trees, total cycles, and largest tree root with tiebreakers).
- **Premium Glassmorphic UI**:
  - Responsive single-page dashboard designed using clean modern CSS variables.
  - Features dark theme, glowing badges, card displays, and visual collapsible node trees.
  - Easy example loader and raw JSON viewer with single-click clipboard copying.
- **Zero-Dependency Integration Test Suite**:
  - Validates API correctness across multiple boundary inputs and rules specified in the challenge.

## Setup Instructions

1. Ensure you have **Node.js** (v18+) installed.
2. In the project root, install dependencies:
   ```bash
   npm install
   ```
3. Copy `.env.example` to `.env` and fill in your identity credentials:
   ```env
   USER_ID=fullname_ddmmyyyy
   EMAIL_ID=your_college_email@college.edu
   ROLL_NUMBER=your_college_roll_number
   PORT=3000
   ```

## Running the Application

To start the server locally:
```bash
npm run dev
```
The application will be accessible at [http://localhost:3000](http://localhost:3000).

## Running Integration Tests

To run the automated tests, ensure the server is running on port 3000, then execute:
```bash
node test.js
```
All assertions should print `[PASS]`.

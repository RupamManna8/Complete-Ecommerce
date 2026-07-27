# ⚡ UrbanVolt | Storefront Frontend

UrbanVolt Storefront is a high-performance, fully-featured, and responsive e-commerce web application built using **React 18**, **Vite**, and **Tailwind CSS**. It provides a modern shopping interface with dynamic page transitions, optimistic UI updates, multi-address shipping selectors, and integrated Razorpay online payments.

This storefront is designed to consume a companion REST API. Although the backend codebase is kept private, it provides several database, indexing, caching, and notification services that power the storefront's key functionalities.

---

## ✨ Features Breakdown

### 🔑 Authentication & Identity Management
* **Dual Auth Modes**: Supports traditional email/password registration and one-click social authentication via **Google OAuth** (`@react-oauth/google`).
* **Real-time Field Validation**: Client-side checks for password strength, formatted inputs, and valid email structures.
* **Recover Password**: A secure forgot-password portal that verifies validation tokens sent via email and displays an active countdown timer corresponding to token expiration.
* **Protected Routes**: Restricts access to cart, checkout, order history, and profile customization pages to logged-in users.

### 🔍 Product Discovery & Browsing
* **Instant Search & Suggestions**: Real-time query matching connected to backend search caches for instant catalog navigation.
* **Smart Catalog Filters**: Filter products by category, rating benchmarks, sorting criteria (latest release, pricing low-to-high, pricing high-to-low, featured status), and featured highlights.
* **Comprehensive Details Page**: Detailed specification grids, rating summaries, stock availability badges, and interactive image galleries.

### 🛒 Cart & Wishlist Systems
* **Optimistic UI Updates**: Instantly adds/removes items from cart and wishlist to ensure a zero-lag user experience.
* **Debounced Item Adjustments**: Adjusting cart quantities triggers a debounced handler to reduce backend API flooding while keeping checkout totals accurate.
* **Navigation Badges**: Real-time item counters dynamically updated in the header.
* **Wishlist Bookmarks**: Bookmark favorite items for future purchasing with one-click conversion to the shopping cart.

### 💳 Checkout & Order Processing
* **Delivery Address Book**: Manage multiple shipping addresses, including adding, deleting, and selecting primary delivery locations.
* **Pincode Autofill Lookup**: Connects with the Indian Postal Pincode API (`api.postalpincode.in`) to fetch and autofill State, District, and Localities based on the typed PIN code.
* **Anti-Bot Order Verification**: Generates an alphanumeric visual CAPTCHA challenge that the user must pass to prevent automated bot orders.
* **Phone Validation**: Restricts shipping numbers to verified 10-digit Indian formats.
* **Flexible Payments**: Supports Cash on Delivery (COD) and Online Payments powered by the **Razorpay Web SDK**.

### 👤 Profile & Purchase History
* **Profile Settings**: View account information and upload profile pictures directly onto Cloudinary storage through backend upload pipelines.
* **Order History Timeline**: Review past purchases with detailed summaries, delivery statuses (Pending, Processing, Shipped, Delivered, Cancelled), payment IDs, and dates.
* **Order Cancellation**: Allows users to cancel "Pending" or "Processing" orders with a specified cancellation reason.

---

## ⚙️ Companion Back-End Services & Architecture

Because the companion backend repository is kept private, the storefront relies on the following backend-driven features, security structures, and database utilities:

### 🚀 Stack & Technologies
* **Runtime**: Node.js
* **Framework**: Express.js
* **Database**: MongoDB (Object modeling via Mongoose)
* **Caching & Rate Limiting**: Upstash Redis
* **Notifications**: SendGrid Mail & Vonage SMS APIs

### 🚀 Search Indexing & Performance
* **In-Memory Hybrid Search Indexing**: The backend implements a custom **B-Tree** and **Inverted Index** on server boot. This parses product names, brands, categories, and keyword metadata to deliver relevance-scored search suggestions to the frontend in real time.
* **Upstash Redis Caching**: Search queries sent from the client are cached in a cloud Redis database with a 60-second TTL (Time-To-Live). If a search is repeated, the server serves the cached database results, reducing response times.

### 🛡️ Backend Security & Rate Limiting
* **Brute-Force Attack Protection**: An Upstash Redis-backed rate limiter intercepts the client's login attempts. It tracks entries using a composite key: `login_attempts:${ip}:${email}`.
* **Account Lockdowns**: If the client submits incorrect credentials more than **3 times in 24 hours**, the backend blocks additional requests (`429 Too Many Requests`).
* **Automated Security Notifications**: Upon locking an account, the backend triggers a security alert email via SendGrid to warn the user of unauthorized login attempts.

### 📧 Transactional Notifications & Storage
* **SendGrid Mail Services**: Dispatches automated HTML emails for critical user events, including Signup Greetings, Order Placement Confirmations, Password Reset Links, and Security Alerts.
* **Cloudinary Asset Storage**: Profile avatar pictures uploaded via the client profile dashboard are processed by the server and securely stored on Cloudinary CDN servers.
* **BigDataCloud API Validation**: Backend validator pipelines verify registration emails and delivery phone numbers against BigDataCloud API definitions before updating user profiles.

---

## 🛣️ API Endpoint Contracts (Consumed routes)

The storefront communicates with the private backend API via the following endpoints:

### 🔐 Authentication Routes (`/api/auth`)
* `GET /current-user` - Retrieves the currently authenticated user (requires token cookie).
* `POST /signup` - Registers a new user and sends a welcome email.
* `POST /login` - Signs in a user (applies Upstash Redis rate-limiter, sets JWT HttpOnly cookie).
* `GET /logout` - Signs out the user by clearing the auth token cookie.
* `POST /google` - Handles Google OAuth sign-in / verification.
* `POST /phone-check` - Validates phone numbers using BigDataCloud API.

### 👤 User Services (`/api/user`)
* `GET /me` - Fetches the authenticated user profile.
* `PUT /update` - Updates name, email, and password.
* `PUT /update-picture` - Uploads a profile picture to Cloudinary (via Multer).
* `GET /address` / `POST /address` / `DELETE /address/:addressId` - Addresses management.
* `GET /cart` / `POST /cart` / `PUT /cart` / `DELETE /cart/:productId` - Shopping cart management.
* `GET /wishlist` / `POST /wishlist` / `DELETE /wishlist/:productId` - Wishlist items.
* `GET /history` / `POST /history` - Order history tracking.
* `POST /initiate-reset-password` - Initiates password recovery.
* `GET /verify-reset-token/:token` - Verifies token validity (used for reset password timer).
* `PUT /reset-password` - Updates the password with the valid token.

### 📦 Product Services (`/api/products`)
* `GET /` - Retrieves paginated products (supports categories, featured state, and sorting options).
* `POST /` - Adds a new product (handles multiple image uploads to Cloudinary).
* `GET /search` - Performs MongoDB query search with Upstash Redis cache (60s TTL).
* `GET /suggestions` - Returns query suggestions using the in-memory Hybrid Search Index.
* `GET /featured` - Returns up to 8 featured products.
* `GET /:idOrSlug` - Fetches a single product by ID or Slug.
* `PUT /:id` - Updates product information.
* `DELETE /:id` - Deletes a product.

### 🛍️ Order Services (`/api/orders`)
* `POST /` - Places a new order (creates a record, appends to user history, and sends email notification).
* `GET /` - Fetches orders placed by the current user.
* `GET /:id` - Fetches details of a specific order.
* `PUT /:id/pay` - Marks an order as paid (updates payment status and ID).
* `PUT /:id/status` - Updates order delivery status.
* `POST /:id/cancel` - Cancels an order (available only for "Pending" or "Processing" orders).

---

## 🛠️ Technology Stack & Libraries

* **Core Runtime**: React 18 + Vite (for lightning-fast HMR and building)
* **Routing**: React Router DOM (v7) with layout grouping (Main layout vs. Centered Auth layout) and custom page scroll-restoration to the top on navigation.
* **State Management**: 
  - **Context Providers**: Custom React Contexts managing global user authentication sessions, cart items, wishlists, dark/light theme triggers, and checkout data.
  - **Redux Toolkit**: Structured global state utilities for UI states.
* **Data Fetching**: Axios + TanStack React Query (v5) for cached server responses, optimistic mutations, and loading states.
* **Aesthetics & Styling**: Tailwind CSS (v3) + PostCSS + Autoprefixer. Includes dark/light mode toggle with theme state persisted in browser `localStorage`.
* **Animations**: Framer Motion for micro-interactions, modal fade-ins, and page transition effects.
* **Vector Icons**: Lucide React.

---

## 🌐 Connected APIs & SDK Integrations

The storefront consumes and interacts with several external services and APIs:

| Integrated API / SDK | Purpose | Implementation Details |
| :--- | :--- | :--- |
| **Razorpay Checkout SDK** | Online Payments | Dynamically injects `checkout.js` on mount and initiates a `new window.Razorpay(options)` overlay handler, passing pre-filled user contact info. |
| **Google OAuth Client** | Social Authentication | Uses `@react-oauth/google` to retrieve credential tokens which are securely validated by the backend. |
| **Postal Pincode API** | Address Lookup | Queries `api.postalpincode.in` to retrieve state, city, and street names associated with the user's PIN code. |
| **Cloudinary Media API** | Avatar Uploads | Streams user profile pictures as multipart form data via a backend proxy directly to Cloudinary storage buckets. |

---

## 🔑 Environment Configuration (`.env`)

Before starting the frontend application, create a `.env` file in the `project/` root directory and add the following keys:

```env
# URL pointing to the REST API server instance
VITE_SERVER_URL="http://localhost:9000"

# Google Auth Client ID (Note: uses VITE_GOOGLE_CLINT_ID exactly as written in the codebase)
VITE_GOOGLE_CLINT_ID="your_google_oauth_client_id.apps.googleusercontent.com"

# Razorpay Test/Live API Public Key
VITE_RAZORPAY_KEY="rzp_test_your_razorpay_key"
```

---

## 🚀 Getting Started

### Prerequisites
* **Node.js** (v18 or higher recommended)
* A running instance of the companion backend API

### Installation & Run

1. Navigate to the frontend directory:
   ```bash
   cd project
   ```

2. Install the required Node packages:
   ```bash
   npm install
   ```

3. Spin up the Vite development server:
   ```bash
   npm run dev
   ```

4. View the application by opening the local port in your browser:
   [http://localhost:5173](http://localhost:5173)

5. To compile the application for production:
   ```bash
   npm run build
   ```
   The compiled build files will be generated inside the `dist/` directory.

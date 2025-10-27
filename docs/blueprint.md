# **App Name**: AgriSecure

## Core Features:

- Dataset Upload & Validation: Allows users to upload agricultural IoT datasets (CSV or Excel), validating file structure and formats.
- Data Cleaning & Preprocessing: Detects and handles missing values, normalizes data, and removes duplicates. Provides a summary of the cleaned dataset.
- Key Generation: Generates secure cryptographic keys (symmetric key) upon user request. The public key or key ID is displayed to the user, and the private key is stored securely on the backend.
- Data Encryption: Encrypts the cleaned dataset using Ascon AEAD with a user-provided key, ensuring confidentiality and integrity. Metadata (timestamp, hash, key ID) is stored securely.
- Data Decryption: Decrypts stored data with key validation. Allows download of decrypted clean data if the key matches. Logs all access attempts.
- Secure Data Transfer: Implements deterministic and traceable data transfer using HTTPS-based API routes. Includes comprehensive audit trails for data movement and key usage.
- Dashboard and Visualization: Presents a dashboard displaying uploaded datasets, encryption status, logs of key activities, integrity verification results, and data size comparisons.

## Style Guidelines:

- Primary color: Forest Green (#228B22), reflecting agriculture and security.
- Background color: Light Beige (#F5F5DC), providing a clean, neutral base.
- Accent color: Terracotta (#E2725B), drawing focus to interactive elements.
- Body and headline font: 'PT Sans', a humanist sans-serif font for a modern and accessible look.
- Code font: 'Source Code Pro' for displaying cryptographic keys and logs.
- Utilize clean, modern icons from a consistent set, emphasizing clarity and usability. Icons will visually represent data status (e.g. encryption status, validation status, file type), user actions (e.g. upload, download), and data categories.
- Emphasize a clear, modular layout to ensure scalability and ease of maintenance.
- Implement subtle animations to guide users and enhance the interactive experience.
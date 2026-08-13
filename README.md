# CR Attendance Pro v3 — FIXED

This build fixes the JavaScript syntax error that prevented the login button from working.

## First-time setup

1. Open PowerShell:
```powershell
cd C:\Users\mk776\Downloads\CR_Attendance_Pro_v3_FIXED\backend
npm install
```

2. Copy `.env.example` to `.env` and set your own CR credentials:
```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/cr_attendance
JWT_SECRET=use_a_long_random_secret_here
CR_NAME=Class Representative
CR_EMAIL=cr@example.com
CR_PASSWORD=ChangeMe123!
RESET_CODE_MINUTES=10
```

3. Make sure MongoDB is running.

4. Create/update the CR account:
```powershell
npm run seed
```

5. Start:
```powershell
npm run dev
```

6. Open:
`http://localhost:5000`

Login with the **CR_EMAIL** and **CR_PASSWORD** values from your `.env`.

## Student import

Required columns:
- Serial Number
- Enrollment Number
- Student Name
- Group

Supported: `.xlsx`, `.xls`, `.csv`.

## Important

If you changed `CR_EMAIL` or `CR_PASSWORD`, run `npm run seed` again.

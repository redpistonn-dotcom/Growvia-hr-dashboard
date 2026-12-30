# HR Portal Frontend

Next.js (App Router), TypeScript and Tailwind. Screens for HR and employees, running on demo data.

```
npm install
npm run dev      # http://localhost:3000
npm test         # attendance, leave, pay and timesheet rules
npm run build
```

Sign in with the HR or Employee button on the sign-in page. The accounts are in `src/lib/demo-accounts.ts`.

| Folder | What is in it |
| --- | --- |
| `src/app` | Routes only: `/employee/*` and `/hr/*` |
| `src/features` | The screens, split into `employee` and `hr` |
| `src/components` | Shared pieces: shell, calendar, payslip, form controls |
| `src/lib/store.ts` | Stand-in for the API. Replace the bodies here with calls to `hr-portal-backend` |
| `src/lib/hr-rules.ts` | Attendance, leave, pay and timesheet rules. Move to the backend |

## Before real use

Nothing here is secure yet. Sign-in, roles and data all live in the browser, and demo data is recreated each day.
The backend has to check passwords and roles, and must return only the signed-in employee's own records.

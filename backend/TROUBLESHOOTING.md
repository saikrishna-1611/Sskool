# Troubleshooting Guide - 401 Unauthorized Error

## Issue: Getting 401 Unauthorized when using valid JWT token in Swagger

### Solution Steps:

### 1. **Authorize in Swagger UI**

After adding `@ApiBearerAuth()` decorator to controllers, you need to authorize in Swagger:

1. Go to Swagger UI: `http://localhost:3000/api/docs`
2. Click the **"Authorize"** button (lock icon) at the top right
3. In the popup, enter your token in this format:
   ```
   Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
   ```
   OR just paste the token without "Bearer" prefix (Swagger adds it automatically)
4. Click **"Authorize"**
5. Click **"Close"**
6. Now try your API request again

### 2. **Verify JWT_SECRET matches**

Make sure your `.env` file has the correct JWT_SECRET:

```bash
# Check your .env file
cat .env | grep JWT_SECRET
```

The JWT_SECRET used to sign the token must match the one in your environment.

### 3. **Check Token Expiration**

Your token expires in 15 minutes (900 seconds). To check if expired:

```bash
# Decode token payload
node -e "
const token = 'YOUR_TOKEN_HERE';
const payload = JSON.parse(Buffer.from(token.split('.')[1], 'base64').toString());
console.log('Expires:', new Date(payload.exp * 1000));
console.log('Is Expired:', Date.now() > payload.exp * 1000);
"
```

If expired, login again to get a new token:

```bash
POST http://localhost:3000/api/v1/auth/login
Content-Type: application/json

{
  "email": "admin@sunrise.com",
  "password": "password123"
}
```

### 4. **Verify Server is Running**

```bash
# Check if server is running
curl http://localhost:3000/api/v1

# Or check logs
npm run start:dev
```

### 5. **Test with cURL**

Test the endpoint directly with cURL to isolate Swagger issues:

```bash
curl -X POST http://localhost:3000/api/v1/teachers \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -H "Content-Type: application/json" \
  -d '{
    "teacherId": "T001",
    "name": "Dr. John Smith",
    "email": "john.smith@school.com",
    "subject": "Mathematics"
  }'
```

### 6. **Check for CORS Issues**

If using Swagger from a different domain, ensure CORS is enabled in `main.ts`:

```typescript
app.enableCors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3001',
  credentials: true,
});
```

### 7. **Verify Token Format**

Your token should have 3 parts separated by dots:
```
header.payload.signature
```

Example:
```
eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOjMsInNjaG9vbElkIjoyLCJzY2hlbWFOYW1lIjoic2Nob29sXzIiLCJyb2xlIjoiQURNSU4iLCJpYXQiOjE3NzIzNjgzNjQsImV4cCI6MTc3MjM2OTI2NH0.4V7TKJ5sCAqt8o-sW8Ohqn0JJ3wvimLl_qwIjKM7OkM
```

### 8. **Check Database Connection**

Ensure PostgreSQL is running and accessible:

```bash
# Test database connection
psql -U your_user -d sskool_master -c "SELECT 1;"
```

### 9. **Restart the Server**

Sometimes a simple restart helps:

```bash
# Stop the server (Ctrl+C)
# Then restart
npm run start:dev
```

### 10. **Check Logs for Errors**

Look at the server logs for any authentication errors:

```bash
# Server logs will show JWT validation errors
# Look for messages like:
# - "Unauthorized"
# - "Invalid token"
# - "Token expired"
```

---

## Common Errors and Solutions

### Error: "Unauthorized" (401)
**Cause:** Token not provided or invalid
**Solution:** 
- Click "Authorize" in Swagger and enter your token
- Make sure token is not expired
- Verify JWT_SECRET matches

### Error: "Schema name not found"
**Cause:** Token doesn't contain schemaName
**Solution:** 
- Login again to get a fresh token
- Ensure you're using a school admin token, not SUPER_ADMIN

### Error: "Teacher ID already exists" (409)
**Cause:** Trying to create a teacher with duplicate teacherId
**Solution:** 
- Use a different teacherId (e.g., T002, T003)
- Or update the existing teacher instead

### Error: "Forbidden" (403)
**Cause:** User doesn't have required role
**Solution:** 
- Ensure you're logged in as ADMIN or TEACHER
- Check the @Roles() decorator on the endpoint

---

## Quick Test Flow

1. **Register a school:**
```bash
POST /api/v1/auth/register-school
{
  "schoolName": "Test School",
  "name": "Admin User",
  "email": "admin@test.com",
  "password": "password123",
  "role": "ADMIN"
}
```

2. **Login:**
```bash
POST /api/v1/auth/login
{
  "email": "admin@test.com",
  "password": "password123"
}
```

3. **Copy the access_token from response**

4. **Authorize in Swagger:**
   - Click "Authorize" button
   - Paste token
   - Click "Authorize" then "Close"

5. **Create a teacher:**
```bash
POST /api/v1/teachers
{
  "teacherId": "T001",
  "name": "Dr. John Smith",
  "email": "john.smith@test.com",
  "subject": "Mathematics"
}
```

---

## Still Having Issues?

If you're still getting 401 errors after trying all the above:

1. Check if the endpoint requires specific roles
2. Verify the JWT strategy is properly configured
3. Check if the global JWT guard is active
4. Look for any middleware that might be blocking the request
5. Enable debug logging in NestJS to see detailed error messages

### Enable Debug Logging:

In `main.ts`, add:
```typescript
app.useLogger(['error', 'warn', 'debug', 'log', 'verbose']);
```

Then restart the server and check logs for detailed error information.

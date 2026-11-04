# Security Cleanup Guide

## Files Removed (Security Risks)

### 1. Export Directory - REMOVED
- `exports/users.json` - Contained user emails and roles
- `exports/church_configs.json` - Contained church configurations
- `exports/churches.json` - Contained church information
- `exports/export-summary.json` - Export summary with metadata

### 2. Admin Scripts - REMOVED
- `create-admin.js` - Contained hardcoded password "admin123"
- `debug-db.js` - Contained database connection details

### 3. Environment File - SECURED
- `.env` - Still exists but should be secured
- `.env.example` - Created as template (safe to share)

## Remaining Security Actions

### 1. Update .env File
```bash
# Change these values in your .env file:
DATABASE_URL="postgresql://new_username:new_password@localhost:5432/church"
JWT_SECRET="generate-new-random-string-here"
```

### 2. Change Database Password
```sql
-- In PostgreSQL:
ALTER USER postgres PASSWORD 'new_secure_password';
```

### 3. Update System Admin Password
- Login as System Admin
- Change password from default

### 4. Add .gitignore (if using Git)
```
.env
exports/
*.log
node_modules/
uploads/
```

## Secure Credentials for New Laptop

### System Admin Login:
- Email: `systemadmin@churchmanagement.com`
- Password: `SystemAdmin123!` (change after first login)

### Database Access:
- Username: `postgres` (change to new username)
- Password: `Abdul003` (change to new password)

## Production Security Checklist

- [ ] Change all default passwords
- [ ] Use environment variables for secrets
- [ ] Enable HTTPS in production
- [ ] Implement rate limiting
- [ ] Add input validation
- [ ] Use parameterized queries
- [ ] Enable CORS properly
- [ ] Add logging and monitoring
- [ ] Regular security updates
- [ ] Backup encryption

## Warning: Never Share These Files
- `.env` file
- Database credentials
- JWT secrets
- User data exports

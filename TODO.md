# Bus Booking App Backend Fixes - TODO

## Approved Plan Implementation Steps

### 1. Create TODO.md (Completed ✅)
- Track progress of fixes

### 2. Fix syntax errors and structural issues in backend/app.py
- Remove duplicate @app.get("/admin-data")
- Fix truncated SQL in admin_data
- Fix "featuredRoutes" → "featured_routes" typo
- Complete /api/cancel endpoint implementation
- Ensure proper function ordering

### 3. Test backend standalone
- Run `cd backend && python app.py`
- Test endpoints: /api/health, /api/meta, /api/search, /api/buses/1, /api/book, /api/admin-data
- Verify no syntax errors

### 4. Test frontend-backend integration
- Run frontend dev server: `cd frontend && npm run dev`
- Test full flow: search → select bus → book seats

### 5. Final validation
- Check database integrity
- Verify all migrations run
- Test admin dashboard data
- attempt_completion

**Next step: Edit backend/app.py**


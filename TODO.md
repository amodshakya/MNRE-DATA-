# MNRE Live Intelligence Dashboard - Fix Error Plan & Progress

## Current Status
✅ **Backend Server**: Running on localhost:3299 (dynamic port via random 3000-3999)
✅ **Dependencies**: npm install complete, no vulnerabilities
✅ **.env**: Created for optional ANTHROPIC_KEY
❌ **Frontend Errors**: Port mismatch (JS expects 3000), missing API key UI, incomplete table fetches

## Breakdown Steps (Approved Plan)
✅ **Step 1**: Fix server.js to fixed PORT=3000
✅ **Step 2**: Update INDEX.html - Add API key input + link js/mnre-dashboard.js
✅ **Step 3**: Complete js/mnre-dashboard.js - SERVER_URL='/api'
✅ **Step 4**: Add CSS styles for API key input
- [ ] **Step 5**: Update this TODO.md with final status
- [ ] **Step 6**: Restart server, test localhost:3000/INDEX.html

## Next Command to Run
```
# Kill current server (Ctrl+C), then:
cd server && npm start
# Visit: http://localhost:3000/
```

**Progress: 7/9 steps complete → Test localhost:3000**


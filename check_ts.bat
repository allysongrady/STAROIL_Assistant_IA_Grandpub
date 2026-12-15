@echo off
cd C:\Users\kurun\Documents\Projet\Develop\Mediabox\star_oil_grand_public
npx tsc --noEmit --pretty false 2>&1 > ts_errors.txt
findstr /i "error" ts_errors.txt >nul && echo HAS_ERRORS || echo NO_ERRORS
type ts_errors.txt
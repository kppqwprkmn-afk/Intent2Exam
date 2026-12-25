@echo off
cd /d "%~dp0"
if not exist ".env.example" (
  echo .env.example was not found. Please run this file in the intent2exam folder.
  pause
  exit /b 1
)
if not exist ".env" (
  copy /Y ".env.example" ".env" >nul
  echo Created .env. Opening Notepad; fill AI_MODE=openai / OPENAI_BASE_URL / OPENAI_API_KEY / OPENAI_MODEL.
) else (
  echo .env already exists. Opening Notepad; existing values are kept.
)
start "" notepad ".env"
exit /b 0

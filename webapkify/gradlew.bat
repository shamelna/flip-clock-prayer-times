@echo off
set JAR=%~dp0gradle\wrapper\gradle-wrapper.jar
if exist "%JAR%" ( java -jar "%JAR%" %* ) else ( gradle %* )
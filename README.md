# StudyShare

Independent student project for Holy Angel University students. [Open StudyShare](https://avipangan.github.io/STUDYSHARE/)

The GitHub Pages edition in docs/ includes the directory and personal study tools. It stores your files and progress only in your browser. The Spring Boot version below adds a shared library, submissions and moderator review.

## Start on macOS

On a fresh clone, install JDK 21 and Maven 3.9+ and run `mvn package` from the project root. Start the application with `java -jar target/studyshare-1.0.jar`. On macOS you can also use `./Build.command` followed by `./Start.command`.

In VS Code, open the project folder and choose Terminal → Run Task → Start StudyShare. Visit http://127.0.0.1:8080 after startup. Leave the terminal open and stop the app with Control-C.

## First session

1. Open Moderator in the footer. Sign in as `moderator` using the random password printed in the startup terminal. The password changes each launch unless you set STUDY_PASSWORD in the server environment. Sign out after review.
2. In Academic directory, choose program, track, year and term. Add a subject using its curriculum name. Reuse that exact name for shared subjects. Use distinct codes for unrelated courses with similar names. See [HAU sources](SOURCES.md) for historical curricula, unassigned courses and coverage gaps. Empty terms are placeholders. Check your cohort before using the material for course planning.
3. Share a Resource accepts one PDF up to 10 MB or a structured quiz or deck. Only the moderator sees pending submissions. Decisions and reasons are stored in review history. Change requests require manual follow-up. Contributors have no accounts.
4. Open approved content from the corresponding subject or global library. My Study stores progress in this browser only.

## Storage and limits

The first run seeds H2 from directory.json. Later edits use the moderator directory editor. The advanced editor takes JSON. Keep program names and existing subject placements, archive retired programs and use six-digit hex colors. Stop the server before backing up the whole data folder, including uploads. Keep that folder private.

This is a local prototype. The browser loads approved resources for filtering. PDF parsing does not detect malware. Public deployment would need managed authentication, HTTPS, upload scanning, storage backups and a deployment security review. Rate limiting is per IP and resets on restart. The department logos come from HAU academic pages. No endorsement is implied.

## Photographs

[Main Building, Patrickroque01](https://commons.wikimedia.org/wiki/File:Holy_Angel_University_Main_Building_(Santo_Rosario,_Angeles,_Pampanga;_05-27-2023).jpg) displayed cropped under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). [Campus fountain, Pancit Canton Media](https://commons.wikimedia.org/wiki/File:Fountain_at_the_Holy_Angel_University_in_Angeles_City,_Pampanga,_Philippines_(2).jpg) displayed cropped, CC0.

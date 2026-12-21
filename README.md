# StudyShare

Independent student project for Holy Angel University students. [Open the shared library](https://studyshare-hau-avipangan.onrender.com/) · [Moderator sign-in](https://studyshare-hau-avipangan.onrender.com/login) · [Personal library](https://avipangan.github.io/STUDYSHARE/)

The GitHub Pages edition in docs/ includes the directory and personal study tools. It stores your files and progress only in your browser. The Spring Boot version below adds a shared library, submissions and moderator review.

## Start on macOS

On a fresh clone, install JDK 21 and Maven 3.9+ and run `mvn package` from the project root. Start the application with `java -jar target/studyshare-1.0.jar`. On macOS you can also use `./Build.command` followed by `./Start.command`.

In VS Code, open the project folder and choose Terminal → Run Task → Start StudyShare. Visit http://127.0.0.1:8080 after startup. Leave the terminal open and stop the app with Control-C.

## First session

1. Open Moderator in the footer. Sign in as `moderator` using the random password printed in the startup terminal. The password changes each launch unless you set STUDY_PASSWORD in the server environment. Sign out after review.
2. In Moderator → Subjects, choose program, track, year and term. Add a subject using its curriculum name. Reuse that exact name for shared subjects. Use distinct codes for unrelated courses with similar names. See [HAU sources](SOURCES.md) for historical curricula, unassigned courses and coverage gaps. Empty terms are placeholders. Check your cohort before using the material for course planning.
3. Share a Resource accepts one PDF up to 10 MB or a structured quiz or deck. Only the moderator sees pending submissions. Decisions and reasons are stored in review history. Change requests require manual follow-up. Contributors have no accounts.
4. From Pending or Resources, choose Edit / Move to correct details, replace a PDF, edit cards or quiz questions, or change the destination and exam period. Approved edits are visible immediately. Closed reviews allow metadata changes only for PDFs.
5. Subjects → Edit / Move renames or moves one placement and carries its linked resources, including Trash. Other placements keep their names. Only empty placements can be deleted.
6. Move to Trash hides a resource and its PDF. Restore returns it to its previous review status. Permanent deletion removes the resource and its review history. Trash counts toward storage until purged.
7. Open approved content from the corresponding subject or global library. My Study stores progress in this browser only.

## Storage and limits

The first run seeds H2 from directory.json. Later edits use the moderator directory editor. The advanced editor takes JSON. Keep program names and existing subject placements, archive retired programs and use six-digit hex colors. Stop the server before backing up the whole data folder, including uploads. Keep that folder private.

This is a student prototype. The browser loads approved resources for filtering. PDF parsing does not detect malware. For larger deployments, add automated scanning and backups and arrange a security review. Rate limiting is per IP and resets on restart. The department logos come from HAU academic pages. No endorsement is implied.

## Photographs

[Main Building, Patrickroque01](https://commons.wikimedia.org/wiki/File:Holy_Angel_University_Main_Building_(Santo_Rosario,_Angeles,_Pampanga;_05-27-2023).jpg) displayed cropped under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). [Campus fountain, Pancit Canton Media](https://commons.wikimedia.org/wiki/File:Fountain_at_the_Holy_Angel_University_in_Angeles_City,_Pampanga,_Philippines_(2).jpg) displayed cropped, CC0.

## Hosted Java service

The Docker image runs the cloud profile with a PostgreSQL connection. Set DATABASE_URL to the provider's PostgreSQL URI and STUDY_PASSWORD to a unique random secret (16–72 bytes) in the host's environment. Never put these values in Git. The server verifies the database TLS certificate. Use the moderator link or /login with username moderator. Review the PDF or question list before publishing. Rejected PDF content is cleared on the hosted server. Requesting changes requires manual follow-up and a new submission.

Approved files, course placements, decks and quizzes are shared across visitors. Saved bookmarks and scores stay on the current browser. Material saved in the GitHub Pages edition is separate. No automatic upload of visitor files takes place.

The server accepts one PDF per submission up to 10 MB, with a combined 400 MiB limit on stored PDF bytes. Other database content and provider quotas can constrain capacity earlier. Free instances can sleep between visits. Keep original files and back up the database. This student project has no malware scanner. Do not submit confidential information or restricted material.

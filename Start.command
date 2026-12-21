#!/bin/zsh
cd "${0:A:h}"
if [[ -x .local-jdk/bin/java ]]; then
  export JAVA_HOME="$PWD/.local-jdk"
elif [[ -x ../../work/amazon-corretto-21.jdk/Contents/Home/bin/java ]]; then
  export JAVA_HOME="$PWD/../../work/amazon-corretto-21.jdk/Contents/Home"
elif [[ -z "$JAVA_HOME" ]]; then
  export JAVA_HOME=$(/usr/libexec/java_home -v 21)
fi
if [[ ! -x "$JAVA_HOME/bin/java" || -z "$JAVA_HOME" ]]; then
  echo "Install Java 21 before starting StudyShare."
  exit 1
fi
echo "Open http://127.0.0.1:8080 when StudyShare starts. Stop with Control-C."
exec "$JAVA_HOME/bin/java" -jar target/studyshare-1.0.jar

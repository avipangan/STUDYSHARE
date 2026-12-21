#!/bin/zsh
cd "${0:A:h}"
if [[ -x .local-jdk/bin/java ]]; then
  export JAVA_HOME="$PWD/.local-jdk"
elif [[ -x ../../work/amazon-corretto-21.jdk/Contents/Home/bin/java ]]; then
  export JAVA_HOME="$PWD/../../work/amazon-corretto-21.jdk/Contents/Home"
fi
if [[ -x .local-maven/bin/mvn ]]; then
  exec .local-maven/bin/mvn -Dmaven.repo.local="$PWD/.local-cache" package
elif [[ -x ../../work/apache-maven-3.9.9/bin/mvn ]]; then
  exec ../../work/apache-maven-3.9.9/bin/mvn -Dmaven.repo.local="$PWD/../../work/repo" package
fi
exec mvn package

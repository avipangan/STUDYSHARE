FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /build
COPY pom.xml .
COPY src src
RUN mvn -B package
FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=build /build/target/studyshare-1.0.jar app.jar
COPY directory.json .
USER 10001
ENV SPRING_PROFILES_ACTIVE=cloud
EXPOSE 10000
ENTRYPOINT ["java","-Xmx260m","-XX:ActiveProcessorCount=2","-jar","app.jar"]

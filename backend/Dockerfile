FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /app
COPY pom.xml .
COPY src ./src
RUN mvn -q -B package

FROM eclipse-temurin:21-jre
COPY --from=build /app/target/designboard-api-1.0.0.jar /app.jar
USER 1000
EXPOSE 9000
ENTRYPOINT ["java","-jar","/app.jar"]

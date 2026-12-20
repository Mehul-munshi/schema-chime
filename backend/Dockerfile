# Stage 1: Build the application with Maven
FROM eclipse-temurin:21-jdk-alpine AS builder

WORKDIR /app

# Copy Maven wrapper and pom.xml first for better layer caching
COPY .mvn/ .mvn/
COPY mvnw pom.xml ./

# Make mvnw executable and download dependencies
RUN chmod +x ./mvnw && ./mvnw dependency:go-offline -DskipTests -q

# Copy the rest of the source code
COPY src/ ./src/

# Package the application (skip tests for faster build)
RUN ./mvnw clean package -DskipTests -q

# Stage 2: Run the application with JRE
FROM eclipse-temurin:21-jre-alpine

WORKDIR /app

# Copy the built JAR from the builder stage
COPY --from=builder /app/target/*.jar app.jar

# Expose the port Render will assign
EXPOSE 8080

# Run the application, respecting Render's dynamic PORT env var
ENTRYPOINT ["java", "-Xmx384m", "-Xms128m", "-jar", "app.jar"]
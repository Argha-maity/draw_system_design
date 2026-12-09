package com.designboard.auth;

import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

/** In-memory brute-force guard: 5 failures per email locks it for 15 minutes. Single instance only. */
@Component
public class LoginLimiter {
    private static final int MAX_FAILURES = 5;
    private static final Duration WINDOW = Duration.ofMinutes(15);

    private record Attempts(int count, Instant since) {}

    private final Map<String, Attempts> failures = new ConcurrentHashMap<>();

    public void check(String email) {
        Attempts a = failures.get(email);
        if (a == null) return;
        if (a.since().plus(WINDOW).isBefore(Instant.now())) {
            failures.remove(email);
        } else if (a.count() >= MAX_FAILURES) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Too many attempts. Try again later.");
        }
    }

    public void failed(String email) {
        failures.merge(email, new Attempts(1, Instant.now()),
                (old, one) -> new Attempts(old.count() + 1, old.since()));
    }

    public void succeeded(String email) {
        failures.remove(email);
    }
}

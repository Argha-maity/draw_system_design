package com.designboard.auth;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.Locale;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/auth")
public class AuthController {

    public record RegisterRequest(
            @NotBlank @Size(max = 80) String name,
            @NotBlank @Email @Size(max = 200) String email,
            @NotBlank @Size(min = 7, max = 72) String password) {}

    public record LoginRequest(
            @NotBlank String email,
            @NotBlank @Size(max = 72) String password) {}

    public record UserView(String id, String name, String email) {}

    public record AuthResponse(String token, UserView user) {}

    private final UserRepository users;
    private final PasswordEncoder passwords;
    private final JwtEncoder jwt;
    private final LoginLimiter limiter;
    private final long ttlHours;

    public AuthController(UserRepository users, PasswordEncoder passwords, JwtEncoder jwt,
                          LoginLimiter limiter, @Value("${app.jwt.ttl-hours:24}") long ttlHours) {
        this.users = users;
        this.passwords = passwords;
        this.jwt = jwt;
        this.limiter = limiter;
        this.ttlHours = ttlHours;
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public AuthResponse register(@Valid @RequestBody RegisterRequest req) {
        if (req.password().getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Password is too long");
        }
        String email = normalize(req.email());
        if (users.findByEmail(email).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "That email is already registered");
        }
        User user = users.save(new User(null, req.name().trim(), email,
                passwords.encode(req.password()), Instant.now()));
        return respond(user);
    }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest req) {
        String email = normalize(req.email());
        limiter.check(email);
        User user = users.findByEmail(email).orElse(null);
        if (user == null || req.password().getBytes(StandardCharsets.UTF_8).length > 72
                || !passwords.matches(req.password(), user.passwordHash())) {
            limiter.failed(email);
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Wrong email or password");
        }
        limiter.succeeded(email);
        return respond(user);
    }

    @GetMapping("/me")
    public UserView me(@AuthenticationPrincipal Jwt token) {
        return users.findById(token.getSubject())
                .map(u -> new UserView(u.id(), u.name(), u.email()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Account not found"));
    }

    private static String normalize(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    private AuthResponse respond(User user) {
        Instant now = Instant.now();
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .subject(user.id())
                .issuedAt(now)
                .expiresAt(now.plus(Duration.ofHours(ttlHours)))
                .build();
        String token = jwt.encode(JwtEncoderParameters.from(
                JwsHeader.with(MacAlgorithm.HS256).build(), claims)).getTokenValue();
        return new AuthResponse(token, new UserView(user.id(), user.name(), user.email()));
    }
}

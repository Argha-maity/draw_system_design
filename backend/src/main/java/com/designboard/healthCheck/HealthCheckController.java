package com.designboard.healthCheck;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping()
public class HealthCheckController {
    @GetMapping("")
    public ResponseEntity<?> healthCheck() {
        return ResponseEntity.ok().body("DesignBoard Server is live...");
    }
}

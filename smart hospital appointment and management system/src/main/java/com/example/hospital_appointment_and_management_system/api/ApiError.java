package com.example.hospital_appointment_and_management_system.api;

import java.time.Instant;

public record ApiError(Instant timestamp, int status, String error, String message) {
}

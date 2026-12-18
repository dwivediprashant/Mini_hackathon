package com.example.hospital_appointment_and_management_system.api;

import com.example.hospital_appointment_and_management_system.model.AppointmentStatus;

import jakarta.validation.constraints.NotNull;

public record AppointmentStatusRequest(@NotNull AppointmentStatus status) {
}

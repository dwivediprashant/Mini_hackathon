package com.example.hospital_appointment_and_management_system.controller;

import java.time.LocalDate;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.example.hospital_appointment_and_management_system.api.AppointmentRequest;
import com.example.hospital_appointment_and_management_system.api.AppointmentResponse;
import com.example.hospital_appointment_and_management_system.api.AppointmentStatusRequest;
import com.example.hospital_appointment_and_management_system.service.AppointmentService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/appointments")
public class AppointmentController {
    private final AppointmentService appointmentService;

    @Autowired
    public AppointmentController(AppointmentService appointmentService) {
        this.appointmentService = appointmentService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public AppointmentResponse book(@Valid @RequestBody AppointmentRequest request) {
        return appointmentService.book(request);
    }

    @GetMapping("/{id}")
    public AppointmentResponse findById(@PathVariable Long id) {
        return appointmentService.findById(id);
    }

    @PutMapping("/{id}/status")
    public AppointmentResponse updateStatus(@PathVariable Long id,
            @Valid @RequestBody AppointmentStatusRequest request) {
        return appointmentService.updateStatus(id, request.status());
    }

    @GetMapping("/queue")
    public List<AppointmentResponse> findQueue(
            @RequestParam(required = false) LocalDate date,
            @RequestParam(required = false) Long doctorId) {
        return appointmentService.findQueue(date, doctorId);
    }
}

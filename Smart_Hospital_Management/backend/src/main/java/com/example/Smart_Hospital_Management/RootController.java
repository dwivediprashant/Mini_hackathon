package com.example.Smart_Hospital_Management;

import java.util.Map;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class RootController {

	@GetMapping("/")
	public Map<String, String> status() {
		return Map.of("status", "Backend is running");
	}
}

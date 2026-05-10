class ApiResponse {
	static success(res, message, data = {}, statusCode = 200) {
		return res.status(statusCode).json({
			success: true,
			message,
			data,
			errors: null,
		});
	}

	static error(res, message, statusCode = 500, errors = null) {
		return res.status(statusCode).json({
			success: false,
			message,
			data: {},
			errors,
		});
	}

	static paginated(res, message, data, page, limit, total) {
		return res.status(200).json({
			success: true,
			message,
			data,
			errors: null,
			pagination: {
				page,
				limit,
				total,
				pages: Math.ceil(total / limit) || 0,
			},
		});
	}
}

module.exports = ApiResponse;

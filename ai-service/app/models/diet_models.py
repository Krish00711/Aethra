from pydantic import BaseModel
from typing import List


class FoodItemDetail(BaseModel):
	name: str
	quantity: float
	unit: str
	calories: float
	protein: float
	carbs: float
	fat: float
	costINR: float


class Meal(BaseModel):
	mealType: str
	time: str
	foods: List[FoodItemDetail]
	totalCalories: float
	totalProtein: float
	totalCarbs: float
	totalFat: float
	estimatedCost: float


class DayDiet(BaseModel):
	day: str
	meals: List[Meal]
	totalCalories: float
	totalProtein: float
	totalCarbs: float
	totalFat: float
	totalCost: float


class GroceryItem(BaseModel):
	item: str
	quantity: str
	estimatedCost: float
	category: str


class DietPlanResponse(BaseModel):
	success: bool
	dailyCalorieTarget: float
	macros: dict
	weeklyPlan: List[DayDiet]
	groceryList: List[GroceryItem]
	notes: str
